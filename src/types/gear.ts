export interface RunningShoe {
  id: string;
  name: string; // e.g. "Nike Vaporfly 3"
  brand: string; // e.g. "Nike", "Asics", "Saucony", "Adidas", "Hoka", "Puma", "Brooks", "New Balance"
  maxMileageKm: number; // typical running shoe lifespan: 500-800 km (default: 650)
  initialMileageKm: number; // if user logged runs before using the app
  currentMileageKm: number; // computed from activities + initial mileage
  purchaseDate?: string;
  isDefault: boolean;
  isRetired: boolean;
  imageUrl?: string; // custom uploaded photo or preset 3D model image
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShoeFormData {
  name: string;
  brand: string;
  maxMileageKm: number;
  initialMileageKm: number;
  purchaseDate: string;
  isDefault: boolean;
  imageUrl?: string;
  notes: string;
}
