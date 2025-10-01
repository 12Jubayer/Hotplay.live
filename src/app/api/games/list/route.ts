import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { fetchAllGames, convertGameXAToAppFormat } from "@/lib/api/gamexaApi";

export async function POST(request: NextRequest) {
  try {
    // Remove authentication requirement for games list - games should be publicly accessible
    const body = await request.json();
    const { game_type } = body;

    try {
      // Fetch games from GameXA API
      console.log("Fetching games from GameXA API...");
      const gamexaGames = await fetchAllGames();
      
      if (gamexaGames && gamexaGames.games && gamexaGames.games.length > 0) {
        // Convert GameXA games to app format
        const formattedGames = convertGameXAToAppFormat(gamexaGames);
        console.log(`Converted ${formattedGames.length} GameXA games to app format`);
        
        // Group games by provider (title field contains provider code)
        const gamesByProvider: Record<string, any[]> = {};
        
        formattedGames.forEach(game => {
          const provider = game.title;
          if (!gamesByProvider[provider]) {
            gamesByProvider[provider] = [];
          }
          gamesByProvider[provider].push(game);
        });
        
        // Also group by categories for easier filtering
        const gamesByCategory: Record<string, any[]> = {};
        
        formattedGames.forEach(game => {
          const category = game.categories;
          if (!gamesByCategory[category]) {
            gamesByCategory[category] = [];
          }
          gamesByCategory[category].push(game);
        });
        
        // Combine both groupings
        const gamesList = {
          ...gamesByProvider,
          ...gamesByCategory
        };
        
        console.log(`Organized games into ${Object.keys(gamesList).length} categories/providers`);
        
        // Return games based on game_type or all games if "all"
        let filteredGamesList;
        if (game_type === "all") {
          filteredGamesList = gamesList;
        } else if (gamesList[game_type]) {
          filteredGamesList = { [game_type]: gamesList[game_type] };
        } else {
          filteredGamesList = {};
        }

        return NextResponse.json({
          success: true,
          gamesList: filteredGamesList
        });
      } else {
        throw new Error("No games received from GameXA API");
      }
    } catch (gamexaError) {
      console.error("GameXA API failed, falling back to mock data:", gamexaError);
      
      // Fallback to mock games if GameXA API fails
      const mockGamesList = {
        slots: [
          {
            id: "slot1",
            name: "Fortune Gems",
            img: "/games/JL-fortune-gems.png",
            device: "mobile,desktop",
            title: "JL",
            categories: "slots",
            bm: "0",
            demo: "1",
            rewriterule: "0",
            exitButton: "1"
          },
          {
            id: "slot2",
            name: "Money Coming",
            img: "/games/JL-money-coming.png",
            device: "mobile,desktop",
            title: "JL",
            categories: "slots",
            bm: "0",
            demo: "1",
            rewriterule: "0",
            exitButton: "1"
          }
        ],
        live_dealers: [
          {
            id: "live1",
            name: "Crazy Time",
            img: "/games/crazy-time.png",
            device: "mobile,desktop",
            title: "EVO",
            categories: "live_dealers",
            bm: "0",
            demo: "0",
            rewriterule: "0",
            exitButton: "1"
          }
        ],
        sport: [
          {
            id: "sport1",
            name: "Boxing King",
            img: "/games/JL-boxing-king.png",
            device: "mobile,desktop",
            title: "JL",
            categories: "sport",
            bm: "0",
            demo: "1",
            rewriterule: "0",
            exitButton: "1"
          }
        ]
      };

      // Return games based on game_type or all games if "all"
      let gamesList;
      if (game_type === "all") {
        gamesList = mockGamesList;
      } else if (mockGamesList[game_type as keyof typeof mockGamesList]) {
        gamesList = { [game_type]: mockGamesList[game_type as keyof typeof mockGamesList] };
      } else {
        gamesList = {};
      }

      return NextResponse.json({
        success: true,
        gamesList
      });
    }
  } catch (error) {
    console.error("Error fetching games list:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch games list",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
