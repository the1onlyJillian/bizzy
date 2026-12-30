-- Menghapus HANYA data dummy BIZZY (bertanda DMY- / "Data dummy").
-- Jalankan di Supabase -> SQL Editor. Tidak bisa dibatalkan.
-- Catatan: kalau produk dummy pernah dijual lewat kasir sungguhan, transaksi itu tetap ada,
-- tetapi tidak lagi terhubung ke produknya.
begin;

delete from public.transactions where transaction_number like 'DMY-%';      -- item transaksi ikut terhapus
delete from public.expenses where description = 'Data dummy';
delete from public.products where sku like 'DMY-%' and description = 'Data dummy'; -- mutasi stok ikut terhapus
delete from public.categories c where c.description = 'Data dummy'
  and not exists (select 1 from public.products p where p.category_id = c.id); -- kategori yang dipakai produk asli tidak dihapus

commit;
