// Tout ce que le dashboard cuisinier emprunte au dashboard admin, au même endroit.
// Si vous déplacez ces composants dans un dossier commun, ne modifiez que ce fichier.
export { Empty, ErrorNotice, Field, Loading, PageHeading, Panel, SuccessNotice } from "../../admin/components/AdminUI";
export { default as ConfirmDialog } from "../../admin/components/ConfirmDialog";
export { default as Header } from "../../admin/components/Header";
export { default as useRequest } from "../../admin/hooks/useRequest";
export { inputStyle, primaryButton, secondaryButton, tableCell, tableHead } from "../../admin/styles";
export { errorMessage } from "../../admin/utils";
