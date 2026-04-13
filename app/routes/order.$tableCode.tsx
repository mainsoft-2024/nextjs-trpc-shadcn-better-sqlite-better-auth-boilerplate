import { useEffect, useState } from 'react';
import { useFetcher } from 'react-router';
import type { Route } from './+types/order.$tableCode';
import { db } from '~/lib/db.server';
import {
  tables,
  menuCategories,
  menuItems,
  orders,
  orderItems,
} from '~/db/schema';
import { eq, asc } from 'drizzle-orm';

import { Button } from '~/components/ui/button';
import { Card, CardContent } from '~/components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetTrigger,
} from '~/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { Input } from '~/components/ui/input';
import { Badge } from '~/components/ui/badge';
import { Separator } from '~/components/ui/separator';
import { ScrollArea } from '~/components/ui/scroll-area';
import {
  UtensilsCrossed,
  ClipboardList,
  ChefHat,
  CheckCircle,
  PartyPopper,
  XCircle,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
} from 'lucide-react';

type CartItem = {
  menuItemId: number;
  name: string;
  price: number;
  quantity: number;
  note: string;
};

export function meta({ data }: Route.MetaArgs) {
  return [{ title: data ? `테이블 ${data.table.name} - 메뉴` : '메뉴' }];
}

export function loader({ params }: Route.LoaderArgs) {
  const tableCode = params.tableCode;
  const table = db
    .select()
    .from(tables)
    .where(eq(tables.accessCode, tableCode))
    .get();

  if (!table) {
    throw new Response('테이블을 찾을 수 없습니다', { status: 404 });
  }

  const categories = db
    .select()
    .from(menuCategories)
    .orderBy(asc(menuCategories.sortOrder))
    .all();
  const items = db
    .select()
    .from(menuItems)
    .where(eq(menuItems.isAvailable, true))
    .orderBy(asc(menuItems.sortOrder))
    .all();

  return { table, categories, items };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent');

  if (intent === 'place-order') {
    let cart: CartItem[] = [];
    try {
      cart = JSON.parse(formData.get('cart') as string) as CartItem[];
    } catch {
      return { error: '장바구니 정보가 올바르지 않습니다' };
    }

    const tableId = Number(formData.get('tableId'));

    if (!cart || cart.length === 0) return { error: '장바구니가 비어있습니다' };

    const totalAmount = cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );

    const order = db
      .insert(orders)
      .values({ tableId, status: 'pending', totalAmount })
      .returning()
      .get();

    for (const item of cart) {
      db.insert(orderItems)
        .values({
          orderId: order.id,
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: item.price,
          note: item.note || null,
        })
        .run();
    }

    return { ok: true, orderId: order.id };
  }

  if (intent === 'check-status') {
    const orderId = Number(formData.get('orderId'));
    const order = db.select().from(orders).where(eq(orders.id, orderId)).get();
    if (!order) return { error: '주문을 찾을 수 없습니다' };
    return { orderStatus: order.status, orderId: order.id };
  }

  return { error: '알 수 없는 요청입니다' };
}

export default function TableOrderPage({ loaderData }: Route.ComponentProps) {
  const { table, categories, items } = loaderData;
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [successOrderId, setSuccessOrderId] = useState<number | null>(null);
  const orderFetcher = useFetcher<typeof action>();

  const statusFetcher = useFetcher<typeof action>();
  const isSubmitting = orderFetcher.state !== 'idle';
  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (orderFetcher.data?.ok) {
      setCart([]);
      setSuccessOrderId(orderFetcher.data.orderId);
    }
  }, [orderFetcher.data]);


  useEffect(() => {
    if (!successOrderId) return;

    statusFetcher.submit(
      { intent: 'check-status', orderId: String(successOrderId) },
      { method: 'post' },
    );

    const interval = setInterval(() => {
      if (statusFetcher.state === 'idle') {
        statusFetcher.submit(
          { intent: 'check-status', orderId: String(successOrderId) },
          { method: 'post' },
        );
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [successOrderId]);

  const currentStatus = statusFetcher.data?.orderStatus ?? 'pending';
  const addToCart = (item: (typeof items)[number]) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c,
        );
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          note: '',
        },
      ];
    });
  };

  const removeFromCart = (menuItemId: number) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  };

  const updateQuantity = (menuItemId: number, qty: number) => {
    if (qty <= 0) return removeFromCart(menuItemId);
    setCart((prev) =>
      prev.map((c) =>
        c.menuItemId === menuItemId ? { ...c, quantity: qty } : c,
      ),
    );
  };

  const updateNote = (menuItemId: number, note: string) => {
    setCart((prev) =>
      prev.map((c) => (c.menuItemId === menuItemId ? { ...c, note } : c)),
    );
  };

  const categoryCounts = categories.reduce<Record<number, number>>(
    (acc: Record<number, number>, category: any) => {
      acc[category.id] = items.filter(
        (item) => item.categoryId === category.id,
      ).length;
      return acc;
    },
    {},
  );

  if (successOrderId) {
    const statusSteps = [
      {
        key: 'pending',
        label: '접수',
        icon: <ClipboardList className="h-5 w-5" />,
        description: '주문이 접수되었습니다',
      },
      {
        key: 'preparing',
        label: '조리중',
        icon: <ChefHat className="h-5 w-5" />,
        description: '맛있게 조리하고 있습니다',
      },
      {
        key: 'ready',
        label: '완료',
        icon: <CheckCircle className="h-5 w-5" />,
        description: '음식이 준비되었습니다',
      },
      {
        key: 'completed',
        label: '전달완료',
        icon: <PartyPopper className="h-5 w-5" />,
        description: '맛있게 드세요!',
      },
    ];

    const currentStepIndex = statusSteps.findIndex((s) => s.key === currentStatus);
    const isCancelled = currentStatus === 'cancelled';

    return (
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center bg-background px-4">
        <Card className="w-full rounded-2xl border-border shadow-lg">
          <CardContent className="space-y-6 p-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">주문번호</p>
              <p className="text-3xl font-bold text-primary">#{successOrderId}</p>
            </div>

            {isCancelled ? (
              <div className="rounded-xl bg-destructive/10 p-4 text-center">
                <XCircle className="mx-auto h-8 w-8 text-destructive" />
                <p className="mt-2 font-semibold text-destructive">주문이 취소되었습니다</p>
              </div>
            ) : (
              <div className="space-y-4">
                {statusSteps.map((step, index) => {
                  const isActive = index === currentStepIndex;
                  const isDone = index < currentStepIndex;

                  return (
                    <div key={step.key} className="flex items-center gap-4">
                      <div
                        className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-xl transition-all ${
                          isActive
                            ? 'scale-110 bg-secondary ring-2 ring-primary'
                            : isDone
                              ? 'bg-accent/30'
                              : 'bg-muted'
                        }`}
                      >
                        {isDone ? <CheckCircle className="h-5 w-5 text-primary" /> : step.icon}
                      </div>
                      <div className="flex-1">
                        <p
                          className={`font-semibold ${
                            isActive
                              ? 'text-primary'
                              : isDone
                                ? 'text-primary'
                                : 'text-muted-foreground'
                          }`}
                        >
                          {step.label}
                        </p>
                        {isActive && (
                          <p className="animate-pulse text-sm text-muted-foreground">
                            {step.description}
                          </p>
                        )}
                        {isDone && <p className="text-sm text-primary">완료</p>}
                      </div>
                      {isActive && (
                        <div className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <Separator />

            <Button
              className="h-12 w-full rounded-xl"
              variant={
                currentStatus === 'completed' || isCancelled ? 'default' : 'outline'
              }
              onClick={() => {
                setSuccessOrderId(null);
              }}
            >
              새로 주문하기
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl bg-background pb-28">
      <header className="sticky top-0 z-30 border-b bg-background/90 px-4 py-4 backdrop-blur">
        <h1 className="font-heading flex items-center gap-2 text-2xl font-extrabold tracking-tight text-primary">
          <UtensilsCrossed className="h-6 w-6" />
          테이블 {table.name}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          원하시는 메뉴를 담고 바로 주문하세요
        </p>
      </header>

      <main className="space-y-4 px-4 py-4">
        <Tabs
          value={activeCategory}
          onValueChange={setActiveCategory}
          className="w-full"
        >
          <ScrollArea className="w-full whitespace-nowrap">
            <TabsList className="inline-flex h-auto min-w-full justify-start gap-2 rounded-xl bg-secondary p-1">
              <TabsTrigger value="all" className="rounded-lg">
                전체
                <Badge variant="secondary" className="ml-2">
                  {items.length}
                </Badge>
              </TabsTrigger>
              {categories.map((category: any) => (
                <TabsTrigger
                  key={category.id}
                  value={String(category.id)}
                  className="rounded-lg"
                >
                  {category.name}
                  <Badge variant="secondary" className="ml-2">
                    {categoryCounts[category.id] ?? 0}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollArea>

          <TabsContent value="all" className="mt-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {items.map((item: any) => (
                <Card
                  key={item.id}
                  className="overflow-hidden rounded-2xl border-border"
                >
                  {item.imagePath ? (
                    <img
                      src={item.imagePath}
                      alt={item.name}
                      className="h-40 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-muted">
                      <span className="text-muted-foreground">이미지 없음</span>
                    </div>
                  )}
                  <CardContent className="p-4">
                    <h3 className="font-semibold">{item.name}</h3>
                    {item.description && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-lg font-bold">
                        {item.price.toLocaleString()}원
                      </span>
                      <Button
                        size="lg"
                        className="rounded-lg"
                        onClick={() => addToCart(item)}
                      >
                        담기
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {categories.map((category: any) => (
            <TabsContent
              key={category.id}
              value={String(category.id)}
              className="mt-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {items
                  .filter((item: any) => item.categoryId === category.id)
                  .map((item: any) => (
                    <Card
                      key={item.id}
                      className="overflow-hidden rounded-2xl border-border"
                    >
                      {item.imagePath ? (
                        <img
                          src={item.imagePath}
                          alt={item.name}
                          className="h-40 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-40 items-center justify-center bg-muted">
                          <span className="text-muted-foreground">
                            이미지 없음
                          </span>
                        </div>
                      )}
                      <CardContent className="p-4">
                        <h3 className="font-semibold">{item.name}</h3>
                        {item.description && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {item.description}
                          </p>
                        )}
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-lg font-bold">
                            {item.price.toLocaleString()}원
                          </span>
                          <Button
                            size="lg"
                            className="rounded-lg"
                            onClick={() => addToCart(item)}
                          >
                            담기
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </main>

      <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto w-auto max-w-3xl">
        <Sheet>
          <SheetTrigger asChild>
            <Button
              className="h-14 w-full rounded-2xl text-lg font-semibold shadow-lg"
              disabled={cartCount === 0}
            >
              <ShoppingCart className="h-5 w-5" /> 장바구니 ({cartCount}) · {cartTotal.toLocaleString()}원
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-[80vh] rounded-t-3xl">
            <SheetHeader>
              <SheetTitle className="text-left text-xl">장바구니</SheetTitle>
            </SheetHeader>

            <div className="mt-4 h-[calc(100%-11rem)]">
              <ScrollArea className="h-full pr-2">
                {cart.length === 0 ? (
                  <div className="flex h-40 items-center justify-center text-muted-foreground">
                    장바구니가 비어있습니다
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cart.map((item) => (
                      <Card key={item.menuItemId} className="rounded-xl">
                        <CardContent className="space-y-3 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="font-semibold">{item.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                {(item.price * item.quantity).toLocaleString()}
                                원
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFromCart(item.menuItemId)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                updateQuantity(
                                  item.menuItemId,
                                  item.quantity - 1,
                                )
                              }
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <Badge
                              variant="secondary"
                              className="min-w-10 justify-center"
                            >
                              {item.quantity}
                            </Badge>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                updateQuantity(
                                  item.menuItemId,
                                  item.quantity + 1,
                                )
                              }
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>

                          <Input
                            value={item.note}
                            onChange={(e) =>
                              updateNote(item.menuItemId, e.target.value)
                            }
                            placeholder="요청사항 (예: 덜 맵게 해주세요)"
                          />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>

            <SheetFooter className="border-t pt-4">
              <div className="w-full space-y-3">
                <Separator />
                {orderFetcher.data?.error && (
                  <p className="text-sm font-medium text-destructive">
                    {orderFetcher.data.error}
                  </p>
                )}
                <orderFetcher.Form method="post" className="w-full">
                  <input type="hidden" name="intent" value="place-order" />
                  <input
                    type="hidden"
                    name="cart"
                    value={JSON.stringify(cart)}
                  />
                  <input type="hidden" name="tableId" value={table.id} />
                  <Button
                    type="submit"
                    disabled={isSubmitting || cartCount === 0}
                    className="h-12 w-full rounded-xl"
                  >
                    {isSubmitting
                      ? '주문 중...'
                      : `${cartTotal.toLocaleString()}원 주문하기`}
                  </Button>
                </orderFetcher.Form>
              </div>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
