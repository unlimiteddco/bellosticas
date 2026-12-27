import type { ReactNode } from "react";
import { Check, MousePointer2 } from "lucide-react";
import s from "./partner.module.css";

/** Las piezas que comparten las escenas. Qué hace cada una en cada paso lo dice el CSS. */

/** Un círculo vacío que se marca. */
export function Tic() {
  return (
    <i className={s.tic}>
      <Check size={12} strokeWidth={3.4} />
    </i>
  );
}

/** El ratón, con el nombre de quien lo lleva. */
export function Raton({ children }: { children: ReactNode }) {
  return (
    <span className={s.cursor}>
      <MousePointer2 size={20} fill="currentColor" stroke="#fff" strokeWidth={1.6} />
      <b>{children}</b>
    </span>
  );
}

/** Los dos botones de una tarjeta; el verde cambia de texto al pulsarlo. */
export function Boton({ no, si, hecho }: { no: string; si: string; hecho: string }) {
  return (
    <div className={s.revisaPie}>
      <span>{no}</span>
      <span className={s.aprobar}>
        <i>{si}</i>
        <i>
          <Check size={15} strokeWidth={3} />
          {hecho}
        </i>
      </span>
    </div>
  );
}
