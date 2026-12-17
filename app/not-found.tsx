import Link from "next/link";
export default function Missing() {
  return (
    <main className="inner">
      <h1>404</h1>
      <p>요청한 페이지가 없거나 비공개 상태입니다.</p>
      <Link href="/">홈으로 돌아가기 ↗</Link>
    </main>
  );
}
