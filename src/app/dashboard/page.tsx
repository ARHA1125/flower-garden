'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import { apiFetch } from '@/lib/api';

interface Invitation {
  id: string;
  slug: string;
  template_id: string;
  groom_name: string;
  bride_name: string;
  event_date: string;
  event_time: string;
  location: string;
  maps_url: string;
}

interface Guest {
  id: string;
  guest_name: string;
  whatsapp: string | null;
  category: string;
  guest_code: string;
}

export default function DashboardPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'edit' | 'guests'>('edit');
  const [message, setMessage] = useState<string | null>(null);

  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchGuests = useCallback(async (invitationId: string) => {
    try {
      const res = await apiFetch(`/api/guests?invitationId=${encodeURIComponent(invitationId)}`);
      const payload = (await res.json()) as { guests?: Guest[]; error?: string };

      if (!res.ok) {
        console.error('Database Error:', payload.error);
        alert(`Error Database: ${payload.error || 'Gagal memuat tamu.'}`);
      } else {
        setGuests(payload.guests ?? []);
      }
    } catch (err) {
      console.error('Fetch Guests Error:', err);
      alert('Gagal terhubung ke server.');
    }
  }, []);

  // Ambil data user, undangan, dan daftar tamu saat halaman dibuka
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const authRes = await apiFetch('/api/auth/me');
        if (!authRes.ok) {
          router.push('/login');
          return;
        }

        // Ambil data undangan milik user yang sedang login
        const invRes = await apiFetch('/api/invitations');
        const invPayload = (await invRes.json()) as {
          invitation?: Invitation | null;
          error?: string;
        };

        if (!invRes.ok) {
          console.error('Database Error:', invPayload.error);
          alert(`Error Database: ${invPayload.error || 'Gagal memuat undangan.'}`);
        }

        if (invPayload.invitation) {
          setInvitation(invPayload.invitation);
          await fetchGuests(invPayload.invitation.id);
        }
      } catch (err) {
        console.error('Dashboard Load Error:', err);
        alert('Gagal memuat data dashboard.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [router, fetchGuests]);

  // Simpan perubahan form Edit Undangan
  const handleSaveInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invitation) return;

    setSaving(true);
    setMessage(null);

    try {
      const res = await apiFetch('/api/invitations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: invitation.id,
          groom_name: invitation.groom_name,
          bride_name: invitation.bride_name,
          event_date: invitation.event_date,
          event_time: invitation.event_time,
          location: invitation.location,
          maps_url: invitation.maps_url,
        }),
      });
      const payload = (await res.json().catch(() => null)) as { error?: string } | null;

      setMessage(
        !res.ok
          ? `Gagal menyimpan: ${payload?.error || 'Terjadi kesalahan.'}`
          : 'Perubahan undangan berhasil disimpan!'
      );
    } catch {
      setMessage('Gagal menyimpan: Koneksi terganggu.');
    } finally {
      setSaving(false);
    }
  };

  // Download template Excel kosong untuk klien
  const handleDownloadTemplate = () => {
    const sample = [
      { 'Nama Tamu': 'Budi Santoso & Partner', 'No WhatsApp': '6281234567890', 'Kategori': 'Teman Kantor' },
      { 'Nama Tamu': 'Keluarga Besar Bpk. Ahmad', 'No WhatsApp': '', 'Kategori': 'Keluarga' },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Daftar Tamu');
    XLSX.writeFile(wb, 'Format_Tamu_FlowerGarden.xlsx');
  };

  // Generator kode acak 6 huruf & angka (contoh: a8f2k9)
  const generateRandomCode = () => {
    return Math.random().toString(36).substring(2, 8);
  };

  // Upload file Excel & otomatis simpan ke database
  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !invitation) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const data = new Uint8Array(evt.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);

      const newGuests = rows
        .map((row) => ({
          invitation_id: invitation.id,
          guest_name: String(row['Nama Tamu'] || row['Nama'] || '').trim(),
          whatsapp: String(row['No WhatsApp'] || row['WA'] || '').trim() || null,
          category: String(row['Kategori'] || 'Umum').trim(),
          guest_code: generateRandomCode(), // <-- Otomatis generate kode unik
        }))
        .filter((g) => g.guest_name.length > 0);

      if (newGuests.length === 0) {
        alert('Tidak ada nama tamu ditemukan. Pastikan nama kolom pertama adalah "Nama Tamu".');
        return;
      }

      try {
        const res = await apiFetch('/api/guests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            invitationId: invitation.id,
            guests: newGuests,
          }),
        });
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        if (!res.ok) {
          alert(`Gagal impor: ${payload?.error || 'Terjadi kesalahan.'}`);
        } else {
          fetchGuests(invitation.id);
          setMessage(`Berhasil menambahkan ${newGuests.length} tamu dari Excel!`);
        }
      } catch {
        alert('Gagal impor: Koneksi terganggu.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Generator Link Undangan + Pengantar WhatsApp
  const handleCopyInviteText = (guest: Guest) => {
    if (!invitation) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    // URL sekarang menggunakan kode acak, bukan nama tamu
    const inviteLink = `${origin}/${invitation.slug}?to=${guest.guest_code}`;

    const waText = `Kepada Yth. Bapak/Ibu/Saudara/i *${guest.guest_name}*,\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Anda untuk hadir dalam acara pernikahan kami *${invitation.groom_name} & ${invitation.bride_name}*.\n\nInfo lengkap acara dapat diakses melalui tautan berikut:\n${inviteLink}\n\nMerupakan suatu kehormatan bagi kami apabila Anda berkenan hadir.\nTerima kasih.`;

    navigator.clipboard.writeText(waText);
    setCopiedId(guest.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-xs text-stone-500">Memuat data...</div>;
  }

  if (!invitation) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-stone-700">Belum ada data undangan yang terhubung ke akun ini.</p>
        <p className="text-xs text-stone-500">Silakan hubungi admin atau tambahkan baris data pada tabel invitations di database PostgreSQL.</p>
        <button onClick={handleLogout} className="px-4 py-2 bg-stone-900 text-white text-xs rounded-lg">Keluar</button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 pb-16">
      {/* Header Dashboard */}
      <header className="bg-white border-b border-stone-200 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-base font-semibold">Client Area</h1>
            <p className="text-xs text-stone-500">
              Link Undangan: <span className="font-mono text-rose-700">/{invitation.slug}</span> ({invitation.template_id})
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-xs font-medium rounded-lg transition"
          >
            Keluar
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 mt-6 space-y-6">
        {/* Notifikasi Sukses / Error */}
        {message && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl">
            {message}
          </div>
        )}

        {/* Navigasi Tab */}
        <div className="flex gap-2 border-b border-stone-200 pb-3">
          <button
            onClick={() => setActiveTab('edit')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition ${
              activeTab === 'edit' ? 'bg-stone-900 text-white' : 'bg-white text-stone-600 border border-stone-200'
            }`}
          >
            1. Edit Data Undangan
          </button>
          <button
            onClick={() => setActiveTab('guests')}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition ${
              activeTab === 'guests' ? 'bg-stone-900 text-white' : 'bg-white text-stone-600 border border-stone-200'
            }`}
          >
            2. Daftar Tamu ({guests.length})
          </button>
        </div>

        {/* =========================================================
            TAB 1: FORM EDIT UNDANGAN
        ========================================================= */}
        {activeTab === 'edit' && (
          <form onSubmit={handleSaveInvitation} className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Nama Mempelai Pria</label>
                <input
                  type="text"
                  value={invitation.groom_name}
                  onChange={(e) => setInvitation({ ...invitation, groom_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white text-stone-900 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Nama Mempelai Wanita</label>
                <input
                  type="text"
                  value={invitation.bride_name}
                  onChange={(e) => setInvitation({ ...invitation, bride_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white text-stone-900 border border-stone-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Tanggal Acara</label>
                <input
                  type="date"
                  value={invitation.event_date}
                  onChange={(e) => setInvitation({ ...invitation, event_date: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white text-stone-900 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Waktu / Jam</label>
                <input
                  type="text"
                  value={invitation.event_time}
                  onChange={(e) => setInvitation({ ...invitation, event_time: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white text-stone-900 border border-stone-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Alamat Lengkap Lokasi</label>
              <textarea
                rows={2}
                value={invitation.location}
                onChange={(e) => setInvitation({ ...invitation, location: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white text-stone-900 border border-stone-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Link Google Maps</label>
              <input
                type="url"
                placeholder="https://maps.google.com/..."
                value={invitation.maps_url || ''}
                onChange={(e) => setInvitation({ ...invitation, maps_url: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white text-stone-900 border border-stone-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-stone-900 text-white text-xs font-medium uppercase tracking-wider rounded-lg hover:bg-stone-800 transition"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </form>
        )}

        {/* =========================================================
            TAB 2: IMPORT EXCEL & GENERATOR LINK TAMU
        ========================================================= */}
        {activeTab === 'guests' && (
          <div className="space-y-6">
            {/* Kotak Upload Excel */}
            <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold">Import Daftar Tamu via Excel</h2>
                  <p className="text-xs text-stone-500">Upload file .xlsx untuk langsung membuat tautan undangan per tamu.</p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-xs font-medium rounded-lg transition"
                >
                  Download Format Excel
                </button>
              </div>

              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleExcelUpload}
                className="block w-full text-xs text-stone-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-stone-900 file:text-white hover:file:bg-stone-800 cursor-pointer"
              />
            </div>

            {/* Tabel Hasil Daftar Tamu */}
            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-600">
                    <tr>
                      <th className="p-3.5">Nama Tamu</th>
                      <th className="p-3.5">Kategori</th>
                      <th className="p-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {guests.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-stone-400">
                          Belum ada daftar tamu. Silakan upload file Excel di atas.
                        </td>
                      </tr>
                    ) : (
                      guests.map((guest) => (
                        <tr key={guest.id}>
                          <td className="p-3.5 font-medium text-stone-900">{guest.guest_name}</td>
                          <td className="p-3.5 text-stone-500">{guest.category}</td>
                          <td className="p-3.5 text-right">
                            <button
                              onClick={() => handleCopyInviteText(guest)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-medium transition"
                            >
                              {copiedId === guest.id ? 'Tersalin!' : 'Salin Teks WA'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}