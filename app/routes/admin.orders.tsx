import { useState, useEffect } from 'react';
import { useFetcher, useRevalidator } from 'react-router';
import type { Route } from './+types/admin.orders';
import { db } from '~/lib/db.server';
import { orders, orderItems, menuItems, tables } from '~/db/schema';
import { eq, desc } from 'drizzle-orm';

import { Button } from '~/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { Separator } from '~/components/ui/separator';
import { ScrollArea } from '~/components/ui/scroll-area';

const statusConfig: Record<
  string,
  { label: string; variant: string; className: string }
> = {
  pending: {
    label: '접수',
    variant: 'outline',
    className: 'bg-amber-50 text-amber-600 border-amber-300',
  },
  preparing: {
    label: '조리중',
    variant: 'outline',
    className: 'bg-blue-50 text-blue-600 border-blue-300',
  },
  ready: {
    label: '완료',
    variant: 'outline',
    className: 'bg-emerald-50 text-emerald-600 border-emerald-300',
  },
  completed: {
    label: '전달완료',
    variant: 'outline',
    className: 'bg-gray-50 text-gray-500 border-gray-300',
  },
  cancelled: {
    label: '취소',
    variant: 'outline',
    className: 'bg-red-50 text-red-500 border-red-300',
  },
};

const statusTabs = [
  { value: 'all', label: '전체' },
  { value: 'pending', label: '접수' },
  { value: 'preparing', label: '조리중' },
  { value: 'ready', label: '완료' },
  { value: 'completed', label: '전달완료' },
  { value: 'cancelled', label: '취소' },
] as const;

type StatusButtonProps = {
  orderId: number;
  newStatus: string;
  label: string;
  variant:
    | 'default'
    | 'secondary'
    | 'destructive'
    | 'outline'
    | 'ghost'
    | 'link';
};

function StatusButton({
  orderId,
  newStatus,
  label,
  variant,
}: StatusButtonProps) {
  const fetcher = useFetcher();

  return (
    <fetcher.Form method="post">
      <input type="hidden" name="intent" value="update-status" />
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="newStatus" value={newStatus} />
      <Button
        type="submit"
        variant={variant}
        size="sm"
        disabled={fetcher.state !== 'idle'}
      >
        {label}
      </Button>
    </fetcher.Form>
  );
}

export const meta: Route.MetaFunction = () => [{ title: '주문 관리' }];

export function loader() {
  const allOrders = db
    .select({ order: orders, tableName: tables.name })
    .from(orders)
    .leftJoin(tables, eq(orders.tableId, tables.id))
    .orderBy(desc(orders.createdAt))
    .all();

  const allOrderItems = db
    .select({ orderItem: orderItems, menuItemName: menuItems.name })
    .from(orderItems)
    .leftJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
    .all();

  const itemsByOrderId = new Map<number, typeof allOrderItems>();
  for (const item of allOrderItems) {
    const list = itemsByOrderId.get(item.orderItem.orderId) || [];
    list.push(item);
    itemsByOrderId.set(item.orderItem.orderId, list);
  }

  const ordersWithItems = allOrders.map((o) => ({
    ...o.order,
    tableName: o.tableName,
    items: itemsByOrderId.get(o.order.id) || [],
  }));

  return { orders: ordersWithItems };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent');

  if (intent === 'update-status') {
    const orderId = Number(formData.get('orderId'));
    const newStatus = formData.get('newStatus') as string;

    const order = db.select().from(orders).where(eq(orders.id, orderId)).get();
    if (!order) return { error: '주문을 찾을 수 없습니다' };

    const validTransitions: Record<string, string[]> = {
      pending: ['preparing', 'cancelled'],
      preparing: ['ready', 'cancelled'],
      ready: ['completed'],
    };

    const allowed = validTransitions[order.status];
    if (!allowed || !allowed.includes(newStatus)) {
      return { error: '유효하지 않은 상태 변경입니다' };
    }

    db.update(orders)
      .set({ status: newStatus })
      .where(eq(orders.id, orderId))
      .run();
    return { ok: true };
  }

  return { error: '알 수 없는 요청입니다' };
}

export default function AdminOrdersRoute({ loaderData }: Route.ComponentProps) {
  const { orders } = loaderData;
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const revalidator = useRevalidator();

  useEffect(() => {
    const interval = setInterval(() => {
      if (revalidator.state === 'idle') {
        revalidator.revalidate();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [revalidator]);

  const filteredOrders =
    statusFilter === 'all'
      ? orders
      : orders.filter((order) => order.status === statusFilter);

  const counts = {
    all: orders.length,
    pending: orders.filter((order) => order.status === 'pending').length,
    preparing: orders.filter((order) => order.status === 'preparing').length,
    ready: orders.filter((order) => order.status === 'ready').length,
    completed: orders.filter((order) => order.status === 'completed').length,
    cancelled: orders.filter((order) => order.status === 'cancelled').length,
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold">주문 관리</h1>
      </div>

      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList className="flex h-auto w-full flex-wrap gap-2">
          {statusTabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label} ({counts[tab.value]})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <ScrollArea className="h-[calc(100vh-220px)]">
        <div className="space-y-4 pr-4">
          {filteredOrders.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                표시할 주문이 없습니다.
              </CardContent>
            </Card>
          ) : (
            filteredOrders.map((order) => {
              const status = statusConfig[order.status] ?? {
                label: order.status,
                variant: 'outline',
                className: '',
              };

              return (
                <Card key={order.id}>
                  <CardHeader className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <CardTitle className="text-lg">
                        주문 #{order.id}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">
                          {order.tableName
                            ? `${order.tableName}`
                            : '테이블 미지정'}
                        </Badge>
                        <Badge
                          variant={status.variant as 'outline'}
                          className={status.className}
                        >
                          {status.label}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      주문 시간:{' '}
                      {new Date(order.createdAt * 1000).toLocaleString('ko-KR')}
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      {order.items.map((item) => {
                        const lineTotal =
                          item.orderItem.quantity * item.orderItem.unitPrice;

                        return (
                          <div
                            key={item.orderItem.id}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-foreground">
                              {item.menuItemName ?? '삭제된 메뉴'}
                            </span>
                            <span className="text-muted-foreground">
                              {item.orderItem.quantity}개 ×{' '}
                              {item.orderItem.unitPrice.toLocaleString()}원 ={' '}
                              {lineTotal.toLocaleString()}원
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>

                  <Separator />

                  <CardFooter className="flex items-center justify-between gap-3 pt-4">
                    <p className="text-base font-bold">
                      총액 {order.totalAmount.toLocaleString()}원
                    </p>
                    <div className="flex items-center gap-2">
                      {order.status === 'pending' && (
                        <>
                          <StatusButton
                            orderId={order.id}
                            newStatus="preparing"
                            label="조리 시작"
                            variant="default"
                          />
                          <StatusButton
                            orderId={order.id}
                            newStatus="cancelled"
                            label="취소"
                            variant="destructive"
                          />
                        </>
                      )}

                      {order.status === 'preparing' && (
                        <>
                          <StatusButton
                            orderId={order.id}
                            newStatus="ready"
                            label="조리 완료"
                            variant="default"
                          />
                          <StatusButton
                            orderId={order.id}
                            newStatus="cancelled"
                            label="취소"
                            variant="destructive"
                          />
                        </>
                      )}

                      {order.status === 'ready' && (
                        <StatusButton
                          orderId={order.id}
                          newStatus="completed"
                          label="전달 완료"
                          variant="secondary"
                        />
                      )}
                    </div>
                  </CardFooter>
                </Card>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
