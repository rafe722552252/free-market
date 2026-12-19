import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import Navbar from "@/components/layout/Navbar";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });
  if (!user) redirect("/login");

  async function updateProfile(formData: FormData) {
    "use server";
    const s = await auth();
    if (!s?.user?.id) return;

    const name = String(formData.get("name") || "").trim();
    const newPassword = String(formData.get("newPassword") || "");

    const dataToUpdate: { name?: string; password?: string } = {};
    if (name) dataToUpdate.name = name;
    if (newPassword.length >= 6) {
      dataToUpdate.password = await bcrypt.hash(newPassword, 12);
    }

    await prisma.user.update({
      where: { id: s.user.id },
      data: dataToUpdate,
    });

    revalidatePath("/dashboard/settings");
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-xl px-4 py-10">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8">
          <h1 className="text-2xl font-extrabold text-white">إعدادات الحساب</h1>
          <p className="mt-1 text-xs text-zinc-400">تعديل الاسم الشخصي أو تحديث كلمة المرور</p>

          <form action={updateProfile} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">الاسم الكامل</label>
              <input
                name="name"
                type="text"
                required
                defaultValue={user.name}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">البريد الإلكتروني (للقراءة فقط)</label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/50 px-4 py-2.5 text-sm text-zinc-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                كلمة مرور جديدة (اتركها فارغة إذا لم ترد تغييرها)
              </label>
              <input
                name="newPassword"
                type="password"
                minLength={6}
                dir="ltr"
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-violet-600 py-3 text-sm font-bold text-white hover:bg-violet-500 transition"
            >
              حفظ التعديلات
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
