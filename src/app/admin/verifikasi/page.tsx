import { AdminShell } from "@/components/admin-shell";
import { VerificationTable } from "./verification-table";

export default function AdminVerificationPage() {
  return (
    <AdminShell active="/admin/verifikasi">
      <section className="flex flex-col gap-4 border-b border-[#E1E6EC] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#245FD4]">Operasional</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17263B]">Verifikasi dokumen</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59687B]">
            Periksa kelengkapan dokumen identitas KTP maupun SIM pelanggan sebelum pesanan diproses dan unit diserahterimakan.
          </p>
        </div>
      </section>

      <VerificationTable />
    </AdminShell>
  );
}
