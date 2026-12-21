<?php

namespace App\Http\Controllers\Webhooks;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\MidtransPaymentService;
use App\Services\OrderLifecycleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MidtransWebhookController extends Controller
{
    public function __construct(
        private MidtransPaymentService $midtransService,
        private OrderLifecycleService $lifecycleService,
    ) {}

    public function __invoke(Request $request): JsonResponse
    {
        $orderId = (string) $request->input('order_id', '');
        $statusCode = (string) $request->input('status_code', '');
        $grossAmount = (string) $request->input('gross_amount', '');
        $signatureKey = (string) $request->input('signature_key', '');

        if (! $this->midtransService->verifySignature($orderId, $statusCode, $grossAmount, $signatureKey)) {
            return response()->json(['message' => 'Signature tidak valid.'], 403);
        }

        /** @var Order|null $order */
        $order = Order::query()->with('payment')->where('order_number', $orderId)->first();

        if ($order === null) {
            return response()->json(['message' => 'Pesanan tidak ditemukan.'], 404);
        }

        if (! is_numeric($grossAmount) || (int) round((float) $grossAmount) !== (int) $order->total_price) {
            return response()->json(['message' => 'Nominal pembayaran tidak sesuai.'], 422);
        }

        $this->lifecycleService->applyPaymentOutcome($order, (array) $request->all());

        return response()->json(['message' => 'OK']);
    }
}
