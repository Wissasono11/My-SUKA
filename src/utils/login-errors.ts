const LOGIN_ERRORS: Record<string, string> = {
  denied: "Masuk gagal. Gunakan akun Google resmi UIN Sunan Kalijaga.",
  state: "Sesi masuk kedaluwarsa. Silakan coba lagi.",
  invalid: "Permintaan masuk tidak valid. Silakan coba lagi.",
  config: "Layanan masuk belum dikonfigurasi.",
  ratelimit: "Terlalu banyak percobaan masuk. Tunggu sebentar lalu coba lagi.",
  unavailable: "Layanan masuk sementara tidak tersedia. Silakan coba lagi sebentar lagi.",
  not_registered: "Email Google Anda belum terdaftar di Identity Directory kampus.",
  account_inactive: "Akun kampus Anda tidak aktif atau ditangguhkan. Hubungi administrator.",
  identity_unavailable: "Identity Directory tidak dapat dihubungi. Periksa koneksi layanan atau coba kembali.",

  idle: "Sesi berakhir karena tidak ada aktivitas. Silakan masuk lagi.",
};

export function getLoginErrorMessage(error?: string): string | undefined {
  return error ? LOGIN_ERRORS[error] : undefined;
}
