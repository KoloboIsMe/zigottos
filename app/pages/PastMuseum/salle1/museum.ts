export interface MuseumObjectData {
  id: string;
  name: string;
  year: number;
  inventoryNumber: string; // e.g. "N° 2006-01"
  plaque: {
    descriptionHistorique: string;
    pourquoiCestImportant: string;
  };
}

export interface RoomData {
  id: string;
  title: string;
  theme: string;
  background: string; // CSS class or token
  objects: MuseumObjectData[];
  hasHook?: boolean; // true only for Salle 1
}
