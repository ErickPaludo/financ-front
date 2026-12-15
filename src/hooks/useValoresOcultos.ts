import { useFlagSalva } from "./useFlagSalva";

// Preferência de esconder os valores em R$ (botão de olho). Salva no localStorage;
// o logout guarda as preferências pelo e-mail e o login seguinte as devolve (utils/preferencias.ts).
export function useValoresOcultos() {
  const [ocultos, setOcultos] = useFlagSalva("valoresOcultos");
  return { ocultos, alternarOcultos: () => setOcultos(!ocultos) };
}
