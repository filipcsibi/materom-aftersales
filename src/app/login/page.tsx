import Image from "next/image";
import { LoginForm } from "./login-form";
import photo from "../../../public/brand/login.jpg";

export default function LoginPage() {
  return (
    <main className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_480px]">
      <section className="relative hidden overflow-hidden bg-navy lg:block">
        <Image
          src={photo}
          alt="LEPAS L8 la apus, lângă o clădire de sticlă"
          fill
          priority
          placeholder="blur"
          sizes="(min-width: 1024px) calc(100vw - 480px), 0px"
          className="object-cover object-[35%_60%]"
        />
        <div className="absolute inset-0 bg-linear-to-b from-navy/70 via-navy/10 to-navy/60" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <Image src="/brand/lepas-alb.png" alt="LEPAS" width={720} height={128} className="h-6 w-auto" />
            <span className="border-l border-white/30 pl-3 text-xs font-light uppercase tracking-[0.25em] text-white/80">
              Aftersales
            </span>
          </div>
          <div className="flex items-end justify-between gap-6">
            <p className="max-w-sm text-sm font-light leading-relaxed text-white/85">
              Suport tehnic și garanție pentru rețeaua de dealeri LEPAS din România.
            </p>
            <p className="text-lg font-light tracking-wide">Drive Your Elegance</p>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center bg-white p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <Image src="/brand/lepas-negru.png" alt="LEPAS" width={720} height={128} className="h-6 w-auto" />
            <span className="border-l border-navy/20 pl-3 text-xs font-light uppercase tracking-[0.25em] text-gray-500">
              Aftersales
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Autentificare</h1>
          <div className="mt-3 h-0.5 w-10 bg-orange" />
          <p className="mb-8 mt-4 text-sm font-light text-gray-600">Portal pentru dealeri și importator.</p>
          <LoginForm />
          <p className="mt-8 text-xs font-light leading-relaxed text-gray-500">
            Conturile sunt create de importator. Dacă nu ai cont sau ai uitat parola, contactează importatorul.
          </p>
        </div>
      </section>
    </main>
  );
}
