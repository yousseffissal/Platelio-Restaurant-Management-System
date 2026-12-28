import { localDate } from "../admin/utils";
export const lossLabels = {
  PEREMPTION:"Péremption", DETERIORATION:"Détérioration", ERREUR_PREPARATION:"Erreur de préparation",
  GASPILLAGE:"Gaspillage", CASSE:"Casse", ECART_INVENTAIRE:"Écart d’inventaire", AUTRE:"Autre"
};
export const chargeLabels = {
  SALAIRES:"Salaires", LOYER:"Loyer", ENERGIE:"Énergie", EAU:"Eau", ENTRETIEN:"Entretien",
  TRANSPORT:"Transport", TELECOMMUNICATIONS:"Télécommunications", AUTRE:"Autre"
};
export const quantity = (n,u) => Number(n??0).toLocaleString("fr-FR",{maximumFractionDigits:6})+" "+(u??"");
export const money = n => n==null?"Non valorisé":Number(n).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" DH";
export const unitMoney = n => n==null?"Non renseigné":Number(n).toLocaleString("fr-FR",{maximumFractionDigits:6})+" DH";
export const currentMonth = () => {
  const today=localDate();
  return {debut:today.slice(0,8)+"01",fin:today};
};
