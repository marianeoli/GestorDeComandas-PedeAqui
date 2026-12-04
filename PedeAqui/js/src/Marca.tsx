import { assetPath, type Settings } from "./api";

export default function Marca({ settings, className = "" }: {
  settings: Pick<Settings, "name" | "logo">;
  className?: string;
}) {
  if (!settings.logo) return <strong className={className}>{settings.name}</strong>;
  const original = settings.logo === "/assets/menu/logocantina.png";
  return <div className={`relative block aspect-[132/75] shrink-0 overflow-hidden rounded-lg bg-white ${className}`}>
    <img src={assetPath(settings.logo)} alt={settings.name}
      className={original ? "absolute -left-[14%] -top-[51%] w-[130%] max-w-none" : "h-full w-full object-contain"} />
  </div>;
}
