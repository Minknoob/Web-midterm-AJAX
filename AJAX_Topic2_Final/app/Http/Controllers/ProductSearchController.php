<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Method 1 (full-page reload) and Method 2 (AJAX) share ONE search() function,
 * so both use the same SQL, the same columns and the same LIMIT 20.
 *
 * Equivalent SQL (Member B must use exactly this query in ws-server.js):
 *   SELECT id,name,category,price,description,created_at FROM products
 *   WHERE name LIKE %q% OR description LIKE %q%
 *   ORDER BY id LIMIT 20
 */
class ProductSearchController extends Controller
{
    private const LIMIT = 20;
    private const MAX_QUERY_LENGTH = 100;

    private function search(Request $request): array
    {
        // Reject non-string input such as ?q[]=x, which would otherwise cause a 500 error.
        $raw = $request->query('q', '');
        $q = is_string($raw) ? mb_substr(trim($raw), 0, self::MAX_QUERY_LENGTH) : '';

        $query = DB::table('products')
            ->select('id', 'name', 'category', 'price', 'description', 'created_at');

        if ($q !== '') {
            // Escape LIKE wildcards so that "%" and "_" typed by the user are matched literally.
            $like = '%' . addcslashes($q, '\\%_') . '%';
            $query->where(function ($w) use ($like) {
                $w->where('name', 'like', $like)
                  ->orWhere('description', 'like', $like);
            });
        }

        return [$q, $query->orderBy('id')->limit(self::LIMIT)->get()];
    }

    // Method 1: GET /reload?q=  -> full Blade page
    public function reload(Request $request)
    {
        [$q, $rows] = $this->search($request);
        return view('reload', ['q' => $q, 'rows' => $rows]);
    }

    // Method 2: GET /api/products?q=  -> JSON
    public function api(Request $request)
    {
        [, $rows] = $this->search($request);
        return response()->json(['rows' => $rows]);
    }

    // Member B: WebSocket demo page (the WebSocket connection itself is served by Node.js).
    public function webSocketPage()
    {
        return view('ws');
    }

    // Start/stop the Node.js product generator only during Experiment 3.
    public function startRealtimeExperiment()
    {
        return $this->setRealtimeExperimentState('start');
    }

    public function stopRealtimeExperiment()
    {
        return $this->setRealtimeExperimentState('stop');
    }

    private function setRealtimeExperimentState(string $action)
    {
        $controlUrl = rtrim((string) config('services.ws.control_url'), '/');
        $controlToken = (string) config('services.ws.control_token');

        if ($controlUrl === '' || $controlToken === '') {
            return response()->json([
                'ok' => false,
                'message' => 'Configure WS_CONTROL_URL and WS_CONTROL_TOKEN in the Laravel and Node environment files.',
            ], 503);
        }

        try {
            $response = Http::withToken($controlToken)
                ->acceptJson()
                ->timeout(3)
                ->post($controlUrl . '/experiment/' . $action);
        } catch (\Throwable $error) {
            report($error);
            return response()->json([
                'ok' => false,
                'message' => 'Cannot reach the Node.js experiment controller. Check that the WebSocket server is running.',
            ], 502);
        }

        if (!$response->successful()) {
            return response()->json([
                'ok' => false,
                'message' => $response->json('message') ?? 'The Node.js server rejected the experiment control request.',
            ], 502);
        }

        return response()->json($response->json() ?? ['ok' => true]);
    }

    // Method 2: GET /ajax  -> static page; data is loaded with fetch()
    public function ajaxPage()
    {
        return view('ajax');
    }
}
