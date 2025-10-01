import { launchGame } from "../api/gamexaApi";
import { useOpenGameMutation } from "./gamesApiSlice";

// Helper to check if a game ID is from GameXA API
export const isGameXAGame = (gameId: string): boolean => {
  // GameXA game IDs are typically in a different format
  // This is a simple check - you may need to adjust based on actual ID formats
  return gameId.includes('_') || /^[A-Z]+_/.test(gameId);
};

// Function to launch a game from either API
export const launchGameFromAnyAPI = async (
  gameId: string, 
  playerId: number | string,
  openGameMutation: ReturnType<typeof useOpenGameMutation>[0]
) => {
  try {
    if (isGameXAGame(gameId)) {
      // Launch game from GameXA API
      const response = await launchGame(Number(playerId), gameId);
      
      if (response.success) {
        return {
          content: {
            game: {
              url: response.game_launch_url,
              iframe: "1", // Assume iframe mode for GameXA games
              sessionId: response.session_id
            }
          }
        };
      }
      throw new Error('Failed to launch GameXA game');
    } else {
      // Launch game from existing API
      const response = await openGameMutation({ gameId }).unwrap();
      
      // Convert the new API response structure to the expected format
      if (response.success && response.game_launch_url) {
        return {
          content: {
            game: {
              url: response.game_launch_url,
              iframe: "1",
              sessionId: response.session_id
            }
          }
        };
      }
      
      return response;
    }
  } catch (error) {
    console.error('Error launching game:', error);
    throw error;
  }
}; 