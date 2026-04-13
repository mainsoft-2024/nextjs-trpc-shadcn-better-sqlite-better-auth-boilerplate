import { useMemo, useState } from 'react';
import { useFetcher, type MetaFunction } from 'react-router';
import { asc, eq } from 'drizzle-orm';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';

import { db } from '~/lib/db.server';
import { menuCategories, menuItems } from '~/db/schema';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table';
import { Badge } from '~/components/ui/badge';
import { Textarea } from '~/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select';
import { Checkbox } from '~/components/ui/checkbox';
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


const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const UPLOAD_DIR = `${process.cwd()}/public/uploads/menu`;

type Category = typeof menuCategories.$inferSelect;
type MenuItem = typeof menuItems.$inferSelect;

type LoaderData = {
  categories: Category[];
  items: MenuItem[];
};

export const meta: MetaFunction = () => [
  { title: '관리자 | 메뉴 관리' },
  { name: 'description', content: '관리자 메뉴/카테고리 관리 페이지' },
];

export function loader() {
  const categories = db
    .select()
    .from(menuCategories)
    .orderBy(asc(menuCategories.sortOrder))
    .all();
  const items = db
    .select()
    .from(menuItems)
    .orderBy(asc(menuItems.sortOrder))
    .all();
  return { categories, items };
}

function getFormNumber(formData: FormData, key: string, fallback = 0) {
  const raw = formData.get(key);
  const num = Number(raw);
  return Number.isFinite(num) ? num : fallback;
}

function toBooleanValue(value: FormDataEntryValue | null) {
  return value === '1' || value === 'true' || value === 'on';
}

async function saveImageFromFormData(formData: FormData) {
  const image = formData.get('image');
  if (!(image instanceof File) || image.size === 0) return null;

  if (!ALLOWED_IMAGE_TYPES.has(image.type)) {
    throw new Error('이미지는 JPG, PNG, WEBP 형식만 업로드할 수 있습니다.');
  }

  if (image.size > MAX_IMAGE_SIZE) {
    throw new Error('이미지 최대 용량은 5MB입니다.');
  }

  const ext = image.name.includes('.')
    ? image.name.split('.').pop()?.toLowerCase()
    : undefined;
  const filename = `${crypto.randomUUID()}.${ext || 'jpg'}`;

  mkdirSync(UPLOAD_DIR, { recursive: true });
  await Bun.write(`${UPLOAD_DIR}/${filename}`, image);

  return `/uploads/menu/${filename}`;
}

function deleteImageFile(imagePath?: string | null) {
  if (!imagePath) return;
  const absolutePath = `${process.cwd()}/public${imagePath}`;
  if (existsSync(absolutePath)) {
    unlinkSync(absolutePath);
  }
}

export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  const intent = formData.get('intent');

  try {
    switch (intent) {
      case 'create-category': {
        const name = String(formData.get('name') ?? '').trim();
        const sortOrder = getFormNumber(formData, 'sortOrder', 0);
        if (!name) throw new Error('카테고리 이름을 입력해주세요.');

        db.insert(menuCategories).values({ name, sortOrder }).run();
        break;
      }

      case 'update-category': {
        const id = getFormNumber(formData, 'id');
        const name = String(formData.get('name') ?? '').trim();
        const sortOrder = getFormNumber(formData, 'sortOrder', 0);
        if (!id) throw new Error('유효한 카테고리 ID가 필요합니다.');
        if (!name) throw new Error('카테고리 이름을 입력해주세요.');

        db.update(menuCategories)
          .set({ name, sortOrder })
          .where(eq(menuCategories.id, id))
          .run();
        break;
      }

      case 'delete-category': {
        const id = getFormNumber(formData, 'id');
        if (!id) throw new Error('유효한 카테고리 ID가 필요합니다.');

        const referenced = db
          .select()
          .from(menuItems)
          .where(eq(menuItems.categoryId, id))
          .get();
        if (referenced) {
          throw new Error(
            '해당 카테고리에 연결된 메뉴가 있어 삭제할 수 없습니다.',
          );
        }

        db.delete(menuCategories).where(eq(menuCategories.id, id)).run();
        break;
      }

      case 'create-item': {
        const categoryId = getFormNumber(formData, 'categoryId');
        const name = String(formData.get('name') ?? '').trim();
        const description =
          String(formData.get('description') ?? '').trim() || null;
        const price = getFormNumber(formData, 'price');
        const sortOrder = getFormNumber(formData, 'sortOrder', 0);
        const isAvailable = toBooleanValue(formData.get('isAvailable'));

        if (!categoryId) throw new Error('카테고리를 선택해주세요.');
        if (!name) throw new Error('메뉴 이름을 입력해주세요.');
        if (price < 0) throw new Error('가격은 0원 이상이어야 합니다.');

        const imagePath = await saveImageFromFormData(formData);

        db.insert(menuItems)
          .values({
            categoryId,
            name,
            description,
            price,
            imagePath,
            isAvailable,
            sortOrder,
          })
          .run();
        break;
      }

      case 'update-item': {
        const id = getFormNumber(formData, 'id');
        const categoryId = getFormNumber(formData, 'categoryId');
        const name = String(formData.get('name') ?? '').trim();
        const description =
          String(formData.get('description') ?? '').trim() || null;
        const price = getFormNumber(formData, 'price');
        const sortOrder = getFormNumber(formData, 'sortOrder', 0);
        const isAvailable = toBooleanValue(formData.get('isAvailable'));

        if (!id) throw new Error('유효한 메뉴 ID가 필요합니다.');
        if (!categoryId) throw new Error('카테고리를 선택해주세요.');
        if (!name) throw new Error('메뉴 이름을 입력해주세요.');
        if (price < 0) throw new Error('가격은 0원 이상이어야 합니다.');

        const current = db
          .select()
          .from(menuItems)
          .where(eq(menuItems.id, id))
          .get();
        if (!current) throw new Error('수정할 메뉴를 찾을 수 없습니다.');

        const newImagePath = await saveImageFromFormData(formData);
        const imagePath = newImagePath ?? current.imagePath;

        db.update(menuItems)
          .set({
            categoryId,
            name,
            description,
            price,
            imagePath,
            isAvailable,
            sortOrder,
          })
          .where(eq(menuItems.id, id))
          .run();

        if (
          newImagePath &&
          current.imagePath &&
          current.imagePath !== newImagePath
        ) {
          deleteImageFile(current.imagePath);
        }
        break;
      }

      case 'delete-item': {
        const id = getFormNumber(formData, 'id');
        if (!id) throw new Error('유효한 메뉴 ID가 필요합니다.');

        const current = db
          .select()
          .from(menuItems)
          .where(eq(menuItems.id, id))
          .get();
        if (current?.imagePath) {
          deleteImageFile(current.imagePath);
        }

        db.delete(menuItems).where(eq(menuItems.id, id)).run();
        break;
      }

      case 'toggle-availability': {
        const id = getFormNumber(formData, 'id');
        if (!id) throw new Error('유효한 메뉴 ID가 필요합니다.');

        const current = db
          .select()
          .from(menuItems)
          .where(eq(menuItems.id, id))
          .get();
        if (!current) throw new Error('메뉴를 찾을 수 없습니다.');

        db.update(menuItems)
          .set({ isAvailable: !current.isAvailable })
          .where(eq(menuItems.id, id))
          .run();
        break;
      }

      default:
        throw new Error('지원하지 않는 요청입니다.');
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : '요청 처리 중 오류가 발생했습니다.',
    };
  }
}

export default function AdminMenuRoute({ loaderData }: { loaderData: LoaderData }) {
  const fetcher = useFetcher<typeof action>();
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [categoryIdForItemForm, setCategoryIdForItemForm] =
    useState<string>('');
  const [availableForItemForm, setAvailableForItemForm] = useState(true);

  const categoryMap = useMemo(
    () =>
      new Map(
        loaderData.categories.map((category) => [category.id, category.name]),
      ),
    [loaderData.categories],
  );

  const isSubmitting = fetcher.state !== 'idle';

  const openCreateCategoryDialog = () => {
    setEditingCategory(null);
    setCategoryDialogOpen(true);
  };

  const openEditCategoryDialog = (category: Category) => {
    setEditingCategory(category);
    setCategoryDialogOpen(true);
  };

  const openCreateItemDialog = () => {
    setEditingItem(null);
    setCategoryIdForItemForm(
      loaderData.categories[0] ? String(loaderData.categories[0].id) : '',
    );
    setAvailableForItemForm(true);
    setItemDialogOpen(true);
  };

  const openEditItemDialog = (item: MenuItem) => {
    setEditingItem(item);
    setCategoryIdForItemForm(String(item.categoryId));
    setAvailableForItemForm(Boolean(item.isAvailable));
    setItemDialogOpen(true);
  };

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold">메뉴 관리</h1>
        <p className="text-muted-foreground text-sm">
          카테고리와 메뉴를 등록하고 판매 상태를 관리하세요.
        </p>
      </header>

      {fetcher.data?.error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {fetcher.data.error}
        </p>
      ) : null}

      <Tabs defaultValue="categories" className="space-y-4">
        <TabsList>
          <TabsTrigger value="categories">카테고리 관리</TabsTrigger>
          <TabsTrigger value="items">메뉴 관리</TabsTrigger>
        </TabsList>

        <TabsContent value="categories">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>카테고리 목록</CardTitle>
              <Dialog
                open={categoryDialogOpen}
                onOpenChange={setCategoryDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button type="button" onClick={openCreateCategoryDialog}>
                    카테고리 추가
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>
                      {editingCategory ? '카테고리 수정' : '카테고리 추가'}
                    </DialogTitle>
                  </DialogHeader>
                  <fetcher.Form method="post" className="space-y-4">
                    <input
                      type="hidden"
                      name="intent"
                      value={
                        editingCategory ? 'update-category' : 'create-category'
                      }
                    />
                    {editingCategory ? (
                      <input
                        type="hidden"
                        name="id"
                        value={editingCategory.id}
                      />
                    ) : null}

                    <div className="space-y-2">
                      <Label htmlFor="category-name">이름</Label>
                      <Input
                        id="category-name"
                        name="name"
                        defaultValue={editingCategory?.name ?? ''}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category-sort-order">정렬순서</Label>
                      <Input
                        id="category-sort-order"
                        name="sortOrder"
                        type="number"
                        defaultValue={editingCategory?.sortOrder ?? 0}
                        required
                      />
                    </div>

                    <DialogFooter>
                      <Button type="submit" disabled={isSubmitting}>
                        저장
                      </Button>
                    </DialogFooter>
                  </fetcher.Form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>이름</TableHead>
                    <TableHead>정렬순서</TableHead>
                    <TableHead className="text-right">액션</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loaderData.categories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>{category.name}</TableCell>
                      <TableCell>{category.sortOrder}</TableCell>
                      <TableCell className="space-x-2 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditCategoryDialog(category)}
                        >
                          수정
                        </Button>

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
                                카테고리를 삭제할까요?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                연결된 메뉴가 있으면 삭제되지 않습니다.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>취소</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => {
                                  fetcher.submit(
                                    {
                                      intent: 'delete-category',
                                      id: String(category.id),
                                    },
                                    { method: 'post' },
                                  );
                                }}
                              >
                                삭제
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="items" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
              <DialogTrigger asChild>
                <Button type="button" onClick={openCreateItemDialog}>
                  메뉴 추가
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem ? '메뉴 수정' : '메뉴 추가'}
                  </DialogTitle>
                </DialogHeader>
                <fetcher.Form
                  method="post"
                  encType="multipart/form-data"
                  className="space-y-4"
                >
                  <input
                    type="hidden"
                    name="intent"
                    value={editingItem ? 'update-item' : 'create-item'}
                  />
                  {editingItem ? (
                    <input type="hidden" name="id" value={editingItem.id} />
                  ) : null}
                  <input
                    type="hidden"
                    name="categoryId"
                    value={categoryIdForItemForm}
                  />
                  <input
                    type="hidden"
                    name="isAvailable"
                    value={availableForItemForm ? '1' : '0'}
                  />

                  <div className="space-y-2">
                    <Label>카테고리</Label>
                    <Select
                      value={categoryIdForItemForm}
                      onValueChange={setCategoryIdForItemForm}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="카테고리 선택" />
                      </SelectTrigger>
                      <SelectContent>
                        {loaderData.categories.map((category) => (
                          <SelectItem
                            key={category.id}
                            value={String(category.id)}
                          >
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="item-name">이름</Label>
                    <Input
                      id="item-name"
                      name="name"
                      defaultValue={editingItem?.name ?? ''}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="item-description">설명</Label>
                    <Textarea
                      id="item-description"
                      name="description"
                      defaultValue={editingItem?.description ?? ''}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="item-price">가격(원)</Label>
                    <Input
                      id="item-price"
                      name="price"
                      type="number"
                      min={0}
                      defaultValue={editingItem?.price ?? 0}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="item-image">이미지</Label>
                    <Input
                      id="item-image"
                      name="image"
                      type="file"
                      accept="image/*"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="item-availability"
                      checked={availableForItemForm}
                      onCheckedChange={(checked) =>
                        setAvailableForItemForm(Boolean(checked))
                      }
                    />
                    <Label htmlFor="item-availability">판매중</Label>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="item-sort-order">정렬순서</Label>
                    <Input
                      id="item-sort-order"
                      name="sortOrder"
                      type="number"
                      defaultValue={editingItem?.sortOrder ?? 0}
                      required
                    />
                  </div>

                  <DialogFooter>
                    <Button type="submit" disabled={isSubmitting}>
                      저장
                    </Button>
                  </DialogFooter>
                </fetcher.Form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {loaderData.items.map((item) => (
              <Card key={item.id}>
                <CardContent className="space-y-4 pt-6">
                  {item.imagePath ? (
                    <img
                      src={item.imagePath}
                      alt={item.name}
                      className="h-40 w-full rounded-md object-cover"
                    />
                  ) : (
                    <div className="bg-muted text-muted-foreground flex h-40 w-full items-center justify-center rounded-md text-sm">
                      이미지 없음
                    </div>
                  )}

                  <div className="space-y-1">
                    <h3 className="font-semibold">{item.name}</h3>
                    <p className="text-muted-foreground text-sm">
                      {categoryMap.get(item.categoryId) ?? '카테고리 없음'}
                    </p>
                    <p className="font-medium">
                      {item.price.toLocaleString()}원
                    </p>
                    <Badge
                      variant={item.isAvailable ? 'default' : 'destructive'}
                    >
                      {item.isAvailable ? '판매중' : '품절'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditItemDialog(item)}
                    >
                      수정
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        fetcher.submit(
                          {
                            intent: 'toggle-availability',
                            id: String(item.id),
                          },
                          { method: 'post' },
                        );
                      }}
                    >
                      상태 변경
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button type="button" variant="destructive" size="sm">
                          삭제
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            메뉴를 삭제할까요?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            삭제된 메뉴는 복구할 수 없습니다.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>취소</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => {
                              fetcher.submit(
                                { intent: 'delete-item', id: String(item.id) },
                                { method: 'post' },
                              );
                            }}
                          >
                            삭제
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </main>
  );
}
