import { createRootRoute, Link, Outlet } from '@tanstack/react-router'

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
})

const linkClass =
  'flex min-h-12 items-center border-b-2 border-transparent px-1 text-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-bold aria-[current=page]:text-ink'

function RootLayout() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <header className="flex items-center justify-between border-b border-line">
        <span className="font-bold">トレーニング記録</span>
        <nav className="flex gap-5">
          <Link to="/" className={linkClass}>
            履歴
          </Link>
          <Link to="/new" className={linkClass}>
            記録する
          </Link>
        </nav>
      </header>
      <main className="pt-8">
        <Outlet />
      </main>
    </div>
  )
}

function NotFound() {
  return (
    <p>
      ページが見つかりません。
      <Link to="/" className="text-accent underline">
        履歴に戻る
      </Link>
    </p>
  )
}
