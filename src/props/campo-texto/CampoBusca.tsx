import { Icon, InputAdornment } from "@mui/material";

import CampoTexto from "./CampoTexto";

// CampoTexto com a lupa à esquerda (pesquisas de listas e a busca dos filtros)
const CampoBusca: React.FC<
  Omit<React.ComponentProps<typeof CampoTexto>, "slotProps"> & {
    rotuloAcessivel?: string; // aria-label, quando não há label visível
  }
> = ({ rotuloAcessivel, ...props }) => (
  <CampoTexto
    {...props}
    slotProps={{
      htmlInput: rotuloAcessivel ? { "aria-label": rotuloAcessivel } : {},
      input: {
        startAdornment: (
          <InputAdornment position="start">
            <Icon fontSize="small">search</Icon>
          </InputAdornment>
        ),
      },
    }}
  />
);

export default CampoBusca;
