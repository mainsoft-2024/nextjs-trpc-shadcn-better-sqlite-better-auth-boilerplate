import { useState } from 'react';
import { redirect } from 'react-router';
import type { Route } from './+types/_index';
import { auth } from '~/lib/auth.server';
import { authClient } from '~/lib/auth-client';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { UtensilsCrossed } from 'lucide-react';

export function meta() {
  return [
    { title: '로그인 | 주문 관리 시스템' },
    { name: 'description', content: '주문 관리 시스템 로그인 및 회원가입' },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (session) {
    throw redirect('/admin/orders');
  }
  return {};
}

export default function IndexPage() {
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [signupError, setSignupError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);

  const handleLoginSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    const { error } = await authClient.signIn.email({
      email: loginEmail,
      password: loginPassword,
    });

    setLoginLoading(false);

    if (error) {
      setLoginError(error.message || '로그인에 실패했습니다.');
      return;
    }

    window.location.href = '/admin/orders';
  };

  const handleSignupSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setSignupError('');
    setSignupLoading(true);

    const { error } = await authClient.signUp.email({
      name: signupName,
      email: signupEmail,
      password: signupPassword,
    });

    setSignupLoading(false);

    if (error) {
      setSignupError(error.message || '회원가입에 실패했습니다.');
      return;
    }

    window.location.href = '/admin/orders';
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="font-heading flex items-center justify-center gap-2 text-2xl">
            <UtensilsCrossed className="h-6 w-6" /> 주문 관리 시스템
          </CardTitle>
          <p className="text-muted-foreground">매장 관리자 로그인</p>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">로그인</TabsTrigger>
              <TabsTrigger value="signup">회원가입</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form className="mt-4 space-y-4" onSubmit={handleLoginSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="login-email">이메일</Label>
                  <Input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(event) => setLoginEmail(event.target.value)}
                    placeholder="admin@example.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">비밀번호</Label>
                  <Input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(event) => setLoginPassword(event.target.value)}
                    placeholder="비밀번호를 입력하세요"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loginLoading}>
                  {loginLoading ? '로그인 중...' : '로그인'}
                </Button>
                {loginError ? (
                  <p className="text-sm text-destructive">{loginError}</p>
                ) : null}
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form className="mt-4 space-y-4" onSubmit={handleSignupSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="signup-name">이름</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    value={signupName}
                    onChange={(event) => setSignupName(event.target.value)}
                    placeholder="홍길동"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">이메일</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    value={signupEmail}
                    onChange={(event) => setSignupEmail(event.target.value)}
                    placeholder="admin@example.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">비밀번호</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    value={signupPassword}
                    onChange={(event) => setSignupPassword(event.target.value)}
                    placeholder="비밀번호를 입력하세요"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={signupLoading}>
                  {signupLoading ? '가입 중...' : '회원가입'}
                </Button>
                {signupError ? (
                  <p className="text-sm text-destructive">{signupError}</p>
                ) : null}
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  );
}