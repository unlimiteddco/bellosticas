/*
 * La firma de correo de David Pérez tal cual la generan en digitalgreen.es/kit-equipo
 * (src/lib/firma.ts de su web): foto con el aro verde, nombre, cargo, LinkedIn y
 * el sello de Google arriba; debajo, la barra verde con el logo que se
 * construye (GIF) y los dos botones. Aquí va dentro de un correo de ejemplo y
 * sin enlaces (es una muestra). Sin teléfono ni correo.
 */
const F = "/clientes/digital-green/firma";

export function FirmaDavid({ asunto, para, alt }: { asunto: string; para: string; alt: string }) {
  return (
    <figure
      className="overflow-hidden rounded-[10px] border border-[var(--v2-line)] bg-white text-[#1e1e1e] shadow-[0_30px_60px_-40px_rgba(4,10,7,0.45)]"
      aria-label={alt}
    >
      {/* la ventana del correo */}
      <div aria-hidden className="flex h-9 items-center gap-1.5 border-b border-black/[0.07] bg-[#f6f7f6] px-3.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
      </div>
      <div className="flex flex-col gap-0 border-b border-black/[0.07] px-5 text-[13px] text-[#5d6b63] md:px-7">
        <p className="border-b border-black/[0.05] py-2.5">
          <span className="mr-2 text-[#9aa09c]">{para.split(":")[0]}:</span>
          {para.split(":").slice(1).join(":").trim()}
        </p>
        <p className="py-2.5 font-medium text-[#1e1e1e]">{asunto}</p>
      </div>
      <div className="flex flex-col gap-6 px-5 py-6 md:px-7 md:py-8" style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
        {/* cuerpo del correo: líneas de texto de relleno */}
        <div aria-hidden className="flex flex-col gap-2.5">
          <span className="h-2.5 w-[38%] rounded-full bg-black/[0.07]" />
          <span className="h-2.5 w-[92%] rounded-full bg-black/[0.05]" />
          <span className="h-2.5 w-[84%] rounded-full bg-black/[0.05]" />
          <span className="h-2.5 w-[60%] rounded-full bg-black/[0.05]" />
        </div>

        {/* la firma */}
        <div className="w-full max-w-[600px]">
          <div className="flex items-center gap-4">
            <img src={`${F}/david-perez.png`} alt="" width={84} height={84} className="h-16 w-16 shrink-0 md:h-[84px] md:w-[84px]" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-[16px] font-bold leading-[1.25] md:text-[18px]">David Pérez</span>
              <span className="text-[13px] font-bold leading-[1.45] text-[#005038]">Sales Director</span>
              <img src={`${F}/linkedin.png`} alt="" width={18} height={18} className="mt-2 h-[18px] w-[18px] rounded-[4px]" />
            </div>
            <img src={`${F}/google-partner.png`} alt="Google Certified Publishing Partner" width={120} height={43} className="hidden h-[43px] w-[120px] shrink-0 sm:block" />
          </div>
          <div className="mt-[18px] flex overflow-hidden rounded-[12px] bg-[#005038]">
            <img src={`${F}/barra-logo.gif`} alt="Digital Green" className="block h-auto w-[41.667%]" />
            <img src={`${F}/btn-barra-media-kit.png`} alt="Pide el media kit" className="block h-auto w-[29.167%]" />
            <img src={`${F}/btn-barra-llamada.png`} alt="Reserva una llamada" className="block h-auto w-[29.167%]" />
          </div>
          <p aria-hidden className="mt-3 text-[9px] leading-[13px] text-[#9aa09c]">
            Este mensaje y sus archivos adjuntos van dirigidos exclusivamente a su destinatario, pudiendo contener información confidencial sometida a
            secreto profesional. No está permitida su comunicación, reproducción o distribución sin la autorización expresa de DIGITAL GREEN, S.L.
          </p>
        </div>
      </div>
    </figure>
  );
}
