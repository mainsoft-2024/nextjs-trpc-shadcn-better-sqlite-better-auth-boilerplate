import { useCallback, useState } from 'react';
import { useFetcher } from 'react-router';
import type { Route } from './+types/admin.tables';
import { db } from '~/lib/db.server';
import { tables, orders } from '~/db/schema';
import { eq, asc, and, notInArray } from 'drizzle-orm';

import { Button } from '~/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '~/components/ui/dialog';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table';
import { Badge } from '~/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '~/components/ui/alert-dialog';
import { toast } from 'sonner';
import { QRCode } from 'react-qrcode-logo';
import { QrCode } from 'lucide-react';

export const meta: Route.MetaFunction = () => [{ title: '테이블 관리' }];

export function loader() {
  const allTables = db.select().from(tables).orderBy(asc(tables.name)).all();
  return { tables: allTables };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent');

  if (intent === 'create-table') {
    const name = String(formData.get('name') ?? '').trim();
    if (!name) return { error: '테이블명을 입력해주세요' };

    db.insert(tables)
      .values({
        name,
        accessCode: crypto.randomUUID().slice(0, 8),
      })
      .run();

    return { success: true };
  }

  if (intent === 'update-table') {
    const id = Number(formData.get('id'));
    const name = String(formData.get('name') ?? '').trim();
    if (!id || !name) return { error: '잘못된 요청입니다' };

    db.update(tables).set({ name }).where(eq(tables.id, id)).run();
    return { success: true };
  }

  if (intent === 'delete-table') {
    const id = Number(formData.get('id'));
    if (!id) return { error: '잘못된 요청입니다' };

    const activeOrders = db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.tableId, id),
          notInArray(orders.status, ['completed', 'cancelled']),
        ),
      )
      .all();

    if (activeOrders.length > 0) {
      return { error: '활성 주문이 있는 테이블은 삭제할 수 없습니다' };
    }

    db.delete(tables).where(eq(tables.id, id)).run();
    return { success: true };
  }

  if (intent === 'regenerate-code') {
    const id = Number(formData.get('id'));
    if (!id) return { error: '잘못된 요청입니다' };

    db.update(tables)
      .set({ accessCode: crypto.randomUUID().slice(0, 8) })
      .where(eq(tables.id, id))
      .run();

    return { success: true };
  }

  return { error: '지원하지 않는 요청입니다' };
}

function getOrderUrl(accessCode: string) {
  if (typeof window === 'undefined') return `/order/${accessCode}`;
  return `${window.location.origin}/order/${accessCode}`;
}

export default function AdminTablesPage({ loaderData }: Route.ComponentProps) {
  const fetcher = useFetcher<typeof action>();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<
    (typeof loaderData.tables)[number] | null
  >(null);
  const [qrTable, setQrTable] = useState<(typeof loaderData.tables)[number] | null>(
    null,
  );

  const copyUrl = async (code: string) => {
    try {
      await navigator.clipboard.writeText(getOrderUrl(code));
      toast.success('주문 URL이 복사되었습니다');
    } catch {
      toast.error('URL 복사에 실패했습니다');
    }
  };


  const downloadQr = useCallback(() => {
    if (!qrTable) return;
    const canvas = document.querySelector(
      '#qr-canvas canvas',
    ) as HTMLCanvasElement;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `table-${qrTable.name}-qr.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [qrTable]);
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-heading">테이블 관리</CardTitle>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>테이블 추가</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>테이블 추가</DialogTitle>
              </DialogHeader>
              <fetcher.Form
                method="post"
                className="space-y-4"
                onSubmit={() => setIsCreateOpen(false)}
              >
                <input type="hidden" name="intent" value="create-table" />
                <div className="space-y-2">
                  <Label htmlFor="create-name">테이블명</Label>
                  <Input
                    id="create-name"
                    name="name"
                    placeholder="예: A-1"
                    required
                  />
                </div>
                <DialogFooter>
                  <Button type="submit">추가</Button>
                </DialogFooter>
              </fetcher.Form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>테이블명</TableHead>
                <TableHead>접속 코드</TableHead>
                <TableHead>주문 URL</TableHead>
                <TableHead className="text-right">액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loaderData.tables.map((table) => {
                const orderUrl = getOrderUrl(table.accessCode);

                return (
                  <TableRow key={table.id}>
                    <TableCell>{table.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="font-mono">
                        {table.accessCode}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground text-sm">
                          {orderUrl}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => copyUrl(table.accessCode)}
                        >
                          복사
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setQrTable(table)}
                        >
                          <QrCode className="h-4 w-4" />
                          QR
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Dialog
                          open={editingTable?.id === table.id}
                          onOpenChange={(open) => {
                            if (!open) setEditingTable(null);
                            else setEditingTable(table);
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingTable(table)}
                            >
                              수정
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>테이블 수정</DialogTitle>
                            </DialogHeader>
                            <fetcher.Form
                              method="post"
                              className="space-y-4"
                              onSubmit={() => setEditingTable(null)}
                            >
                              <input
                                type="hidden"
                                name="intent"
                                value="update-table"
                              />
                              <input type="hidden" name="id" value={table.id} />
                              <div className="space-y-2">
                                <Label htmlFor={`edit-name-${table.id}`}>
                                  테이블명
                                </Label>
                                <Input
                                  id={`edit-name-${table.id}`}
                                  name="name"
                                  defaultValue={table.name}
                                  required
                                />
                              </div>
                              <DialogFooter>
                                <Button type="submit">저장</Button>
                              </DialogFooter>
                            </fetcher.Form>
                          </DialogContent>
                        </Dialog>

                        <fetcher.Form
                          method="post"
                          onSubmit={(event) => {
                            if (
                              !window.confirm('접속 코드를 재생성하시겠습니까?')
                            ) {
                              event.preventDefault();
                            }
                          }}
                        >
                          <input
                            type="hidden"
                            name="intent"
                            value="regenerate-code"
                          />
                          <input type="hidden" name="id" value={table.id} />
                          <Button type="submit" variant="outline" size="sm">
                            코드 재생성
                          </Button>
                        </fetcher.Form>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                            >
                              삭제
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                테이블을 삭제할까요?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                활성 주문이 있는 경우 삭제할 수 없습니다.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>취소</AlertDialogCancel>
                              <fetcher.Form method="post">
                                <input
                                  type="hidden"
                                  name="intent"
                                  value="delete-table"
                                />
                                <input
                                  type="hidden"
                                  name="id"
                                  value={table.id}
                                />
                                <AlertDialogAction asChild>
                                  <Button type="submit" variant="destructive">
                                    삭제
                                  </Button>
                                </AlertDialogAction>
                              </fetcher.Form>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!qrTable} onOpenChange={(open) => !open && setQrTable(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center font-heading text-xl">
              테이블 {qrTable?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <div id="qr-canvas" className="rounded-2xl border bg-white p-4">
              {qrTable && (
                <QRCode
                  value={getOrderUrl(qrTable.accessCode)}
                  size={250}
                  qrStyle="dots"
                  eyeRadius={8}
                  fgColor="#2563EB"
                />
              )}
            </div>
            <p className="text-sm text-muted-foreground break-all text-center">
              {qrTable && getOrderUrl(qrTable.accessCode)}
            </p>
          </div>
          <DialogFooter className="flex gap-2 sm:justify-center">
            <Button
              variant="outline"
              onClick={() => qrTable && copyUrl(qrTable.accessCode)}
            >
              URL 복사
            </Button>
            <Button onClick={downloadQr}>이미지 저장</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
