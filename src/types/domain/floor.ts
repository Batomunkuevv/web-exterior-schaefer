export type ApartamentType = {
    id: string;
    description: string;
    tourUrl: string;
    occluder: string;
};

export type FloorType = {
    id: number;
    description: string;
    apartaments: ApartamentType[];
};
