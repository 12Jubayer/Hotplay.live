import axios from 'axios';

interface GameXAAuthResponse {
  token: string;
  agent: {
    id: number;
    agent_code: string;
    name: string;
    email: string;
    role: string;
    balance: number;
  };
}

interface GameXAGame {
  id: number;
  game_uid: string;
  game_name: string;
  provider_id: number;
  game_type: string;
  status: string;
  image_url: string;
  min_bet: number;
  max_bet: number;
  rtp: number;
  volatility: string;
  provider_code: string;
  provider_name: string;
  provider_logo: string;
  created_at: string;
  updated_at: string;
}

interface GameXAGamesResponse {
  success: boolean;
  games: GameXAGame[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  filters: {
    search: string | null;
    provider: string | null;
    type: string | null;
    status: string;
  };
}

interface GameXAProviderResponse {
  success: boolean;
  provider: {
    id: number;
    provider_code: string;
    provider_name: string;
    logo_url: string;
  };
  games: GameXAGame[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

interface GameXALaunchResponse {
  success: boolean;
  game_launch_url: string;
  session_id: string;
}

interface AppGameFormat {
  id: string;
  name: string;
  img: string;
  device: string;
  title: string;
  categories: string;
  bm: string;
  demo: string;
  rewriterule: string;
  exitButton: string;
}

// Call our proxy API instead of direct GameXA API
async function callGameXAProxy(endpoint: string, method: string, data?: any, params?: any) {
  try {
    // Get the base URL for client-side requests
    const baseURL = typeof window !== 'undefined'
      ? window.location.origin
      : (process.env.NEXTAUTH_URL || 'http://localhost:3002');
    
    const response = await axios.post(`${baseURL}/api/gamexa-proxy`, {
      endpoint,
      method,
      data,
      params
    });
    
    return response.data;
  } catch (error) {
    console.error(`GameXA Proxy Error (${endpoint}):`, error);
    throw error;
  }
}

// Authentication
export const loginToGameXA = async (): Promise<GameXAAuthResponse> => {
  try {
    const response = await callGameXAProxy('/api/auth/login', 'POST', {
      agent_code: "AG1753460066476M195",
      password: "12345abcd"
    });
    
    return response;
  } catch (error) {
    console.error('GameXA Login Error:', error);
    throw error;
  }
};

// Get all games
export const fetchAllGames = async (params = {}): Promise<GameXAGamesResponse> => {
  try {
    const response = await callGameXAProxy('/api/games', 'GET', null, {
      limit: 1000,
      status: 'active',
      ...params
    });
    
    return response;
  } catch (error) {
    console.error('GameXA Fetch Games Error:', error);
    throw error;
  }
};

// Get games by provider
export const fetchGamesByProvider = async (providerCode: string): Promise<GameXAProviderResponse> => {
  try {
    const response = await callGameXAProxy(`/api/games/provider/${providerCode}`, 'GET', null, {
      limit: 100,
      status: 'active'
    });
    
    return response;
  } catch (error) {
    console.error(`GameXA Fetch Provider Games Error (${providerCode}):`, error);
    throw error;
  }
};

// Launch game
export const launchGame = async (playerId: number, gameUid: string): Promise<GameXALaunchResponse> => {
  try {
    const response = await callGameXAProxy('/api/games/launch', 'POST', {
      player_id: playerId,
      game_uid: gameUid
    });
    
    return response;
  } catch (error) {
    console.error('GameXA Launch Game Error:', error);
    throw error;
  }
};

// Convert GameXA games to your app's format
export const convertGameXAToAppFormat = (gamexaGames: GameXAGamesResponse): AppGameFormat[] => {
  if (!gamexaGames || !gamexaGames.games) return [];
  
  return gamexaGames.games.map((game: GameXAGame) => {
    // Map game categories based on game_type
    let category;
    switch (game.game_type) {
      case 'slot':
        category = 'slots';
        break;
      case 'table':
      case 'card':
        category = 'live_dealers';
        break;
      case 'lottery':
        category = 'lottery';
        break;
      case 'sports':
        category = 'sport';
        break;
      case 'poker':
      case 'video_poker':
        category = 'video_poker';
        break;
      default:
        category = 'slots';
    }
    
    return {
      id: game.game_uid,
      name: game.game_name,
      img: game.image_url,
      device: 'mobile,desktop', // Assuming all games support both
      title: game.provider_code, // Using provider code as title
      categories: category,
      bm: '0',
      demo: '1', // Assuming demo is available
      rewriterule: '0',
      exitButton: '1'
    };
  });
}; 