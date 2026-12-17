/* Konfigurasi dan daftar harga. Ubah file ini, bukan app.js. */

const CONFIG = {
  // URL Google Apps Script (berakhiran /exec). Boleh dikosongkan,
  // lalu diisi lewat menu Pengaturan di halaman.
  formEndpoint: ""
};

// Dipakai untuk menghitung harga bila pesanan belum punya harga.
// Harga = THEMES[].harga + DURASI[].tambah
// Contoh isi:
//   { nama: "Nama Tema", harga: 100000 }
const THEMES = [];

// Contoh isi:
//   { label: "6 bulan", tambah: 0 }
const DURASI = [];
