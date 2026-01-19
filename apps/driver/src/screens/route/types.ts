export interface RouteStop {
  id: string;
  shipmentId: string;
  customerName: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  packageDetails: {
    weight: number;
    requiresSignature: boolean;
    description?: string;
  };
  instructions?: string;
  status: 'pending' | 'in_progress' | 'completed';
  eta?: string;
  distance?: number;
}

export interface TurnInstruction {
  text: string;
  distance: number;
  type: 'left' | 'right' | 'straight' | 'u-turn';
}

