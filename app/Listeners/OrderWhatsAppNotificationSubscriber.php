<?php

namespace App\Listeners;

use App\Events\OrderCancelled;
use App\Events\OrderCompleted;
use App\Events\OrderCreated;
use App\Events\OrderStatusChanged;
use App\Events\PaymentFailed;
use App\Events\PaymentSucceeded;
use App\Services\WhatsAppNotificationService;
use Illuminate\Events\Dispatcher;

class OrderWhatsAppNotificationSubscriber
{
    public function __construct(
        private WhatsAppNotificationService $notificationService,
    ) {}

    public function handleOrderCreated(OrderCreated $event): void
    {
        $this->notificationService->dispatchOrderCreated($event->order);
    }

    public function handlePaymentSucceeded(PaymentSucceeded $event): void
    {
        $this->notificationService->dispatchPaymentSucceeded($event->order);
    }

    public function handlePaymentFailed(PaymentFailed $event): void
    {
        $this->notificationService->dispatchPaymentFailed($event->order, $event->reason);
    }

    public function handleOrderStatusChanged(OrderStatusChanged $event): void
    {
        $this->notificationService->dispatchOrderStatusChanged(
            $event->order,
            $event->previousStatus,
            $event->newStatus,
        );
    }

    public function handleOrderCancelled(OrderCancelled $event): void
    {
        $this->notificationService->dispatchOrderCancelled($event->order, $event->reason);
    }

    public function handleOrderCompleted(OrderCompleted $event): void
    {
        $this->notificationService->dispatchOrderCompleted($event->order);
    }

    /**
     * @return array<class-string, string>
     */
    public function subscribe(Dispatcher $events): array
    {
        return [
            OrderCreated::class => 'handleOrderCreated',
            PaymentSucceeded::class => 'handlePaymentSucceeded',
            PaymentFailed::class => 'handlePaymentFailed',
            OrderStatusChanged::class => 'handleOrderStatusChanged',
            OrderCancelled::class => 'handleOrderCancelled',
            OrderCompleted::class => 'handleOrderCompleted',
        ];
    }
}
