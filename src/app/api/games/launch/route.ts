import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { launchGame } from "@/lib/api/gamexaApi";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch (jsonError) {
      console.error("JSON parsing error:", jsonError);
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      );
    }
    
    const { gameId, playerId } = body;

    if (!gameId) {
      return NextResponse.json(
        { error: "Game ID is required" },
        { status: 400 }
      );
    }

    // Use the provided playerId or generate one from session user ID
    let numericPlayerId: number;
    
    if (playerId) {
      numericPlayerId = typeof playerId === 'string' ?
        parseInt(playerId.replace(/\D/g, '')) || Date.now() :
        Number(playerId);
    } else {
      // Generate a numeric player ID from the user's string ID
      // Use a hash of the user ID to create a consistent numeric ID
      const userId = session.user.id || session.user.email || 'default';
      const userIdHash = userId.split('').reduce((hash, char) => {
        return ((hash << 5) - hash) + char.charCodeAt(0);
      }, 0);
      numericPlayerId = Math.abs(userIdHash);
    }

    try {
      // Try to launch the game using GameXA API
      const gameResponse = await launchGame(numericPlayerId, gameId);
      
      if (gameResponse.success) {
        return NextResponse.json({
          success: true,
          game_launch_url: gameResponse.game_launch_url,
          session_id: gameResponse.session_id,
        });
      } else {
        throw new Error("Failed to launch game from GameXA");
      }
    } catch (gameXAError) {
      console.error("GameXA launch failed, falling back to mock:", gameXAError);
      
      // Fallback to mock response if GameXA fails
      const sessionId = `fallback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const mockGameUrl = `https://demo.pragmaticplay.net/gs2c/openGame.do?gameSymbol=vs20olympgate&websiteUrl=https%3A%2F%2Fdemogamesfree.pragmaticplay.net&jurisdiction=99&lobby_url=https%3A%2F%2Fwww.pragmaticplay.com%2Fen%2F&lang=en`;
      
      return NextResponse.json({
        success: true,
        game_launch_url: mockGameUrl,
        session_id: sessionId,
      });
    }
  } catch (error) {
    console.error("Error launching game:", error);
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to launch game",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
