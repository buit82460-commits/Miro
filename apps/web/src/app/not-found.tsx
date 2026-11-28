import Link from 'next/link';

export default function NotFound() {
  return (
    <main style={{ padding: '48px 24px', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 22, marginBottom: 12 }}>Không tìm thấy trang</h1>
      <p style={{ color: '#555', marginBottom: 24 }}>
        Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển.
      </p>
      <Link href="/overview">Về Tổng quan</Link>
    </main>
  );
}
