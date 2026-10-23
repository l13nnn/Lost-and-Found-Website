const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export interface Item {
  id: string;
  title: string;
  description: string;
  category: 'LOST' | 'FOUND';
  location: string;
  date: string;
  contact: string;
  imageUrl?: string;
  status: 'PENDING' | 'RESOLVED';
}

export async function fetchItems(type?: 'LOST' | 'FOUND'): Promise<Item[]> {
  const url = type ? `${API_BASE_URL}/items?type=${type}` : `${API_BASE_URL}/items`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Gagal mengambil data barang');
  return res.json();
}

export async function createItem(formData: FormData): Promise<Item> {
  const res = await fetch(`${API_BASE_URL}/items`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error('Gagal menambahkan barang');
  return res.json();
}