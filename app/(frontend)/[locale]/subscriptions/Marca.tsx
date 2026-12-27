import s from "./partner.module.css";

/** El logotipo de BePartners: se construye como el del estudio, palabra recta y palabra en cursiva. */
export function Marca({ className = "" }: { className?: string }) {
  return (
    <span className={`${s.marca} ${className}`}>
      <span>Be</span>
      <em>partners</em>
    </span>
  );
}
