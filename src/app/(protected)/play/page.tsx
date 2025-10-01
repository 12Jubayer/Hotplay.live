"use client";
import SecondaryButton from "@/components/buttons/SecondaryButton";
import GameOpeningLoader from "@/components/loader/GameOpeningLoader";
import useGetCurrentUser from "@/hook/useCurrentUser";
import { launchGameFromAnyAPI } from "@/lib/features/gameService";
import { useOpenGameMutation } from "@/lib/features/gamesApiSlice";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";

const Play = () => {
  const [openGame, { isLoading }] = useOpenGameMutation();
  const [isIframeLoading, setIsLoading] = useState(true);
  const gameId = useSearchParams().get("gameId") || "";
  const user: any = useGetCurrentUser();
  const router = useRouter();

  const [iframe, setIframe] = useState("");
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("Game is not available");

  useEffect(() => {
    // Check if user is authenticated
    if (!user) {
      console.log("User not authenticated, redirecting to login");
      setError(true);
      setErrorMessage("Please log in to play games");
      
      // Add a small delay before redirecting to show the error message
      const redirectTimer = setTimeout(() => {
        router.push("/login");
      }, 2000);
      
      return () => clearTimeout(redirectTimer);
    }

    // Check if we have a valid game ID
    if (!gameId || gameId.trim() === "") {
      console.log("No gameId found in URL params. Current gameId:", gameId);
      setError(true);
      setErrorMessage("Invalid game selection");
      return;
    }

    console.log("Launching game with ID:", gameId, "for user:", user.id);

    launchGameFromAnyAPI(gameId, user.id, openGame)
      .then((res) => {
        if (res) {
          // Handle different response structures
          let url, iframeMode;
          
          if (res.content && res.content.game) {
            // Old API structure
            url = res.content.game.url;
            iframeMode = res.content.game.iframe;
          } else if (res.game_launch_url) {
            // New API structure from games/launch
            url = res.game_launch_url;
            iframeMode = "1"; // Default to iframe mode
          } else if (res.success && res.game_launch_url) {
            // GameXA API structure
            url = res.game_launch_url;
            iframeMode = "1";
          } else {
            throw new Error("Invalid response structure");
          }
          
          if (iframeMode == "0") {
            location.href = url;
          } else {
            console.log("Game URL:", url);
            setIframe(url);
          }
        }
      })
      .catch((error) => {
        console.error("Open game error:", error);
        setError(true);
        setErrorMessage("Failed to launch game. Please try again.");
      });
  }, [gameId, user, router, openGame]);

  return (
    <div>
      {(isLoading || isIframeLoading) && !error && <GameOpeningLoader />}
      {!isLoading && !error && iframe && (
        <div className="w-full h-screen ">
          <iframe
            src={iframe}
            className="w-full h-full border-0 rounded-b-lg"
            onLoad={() => setIsLoading(false)}
            allowFullScreen
          />
        </div>
      )}
      {!isLoading && error && (
        <div className="w-full h-screen bg-[#006165] flex justify-center items-center">
          <div className="w-[280px] md:w-[320px] lg:w-[350px] bg-white overflow-hidden rounded-xl">
            <div className="h-[70%] w-full bg-red-500 px-8 py-2">
              <h3 className="text-2xl font-semibold text-white">Error</h3>

              <p className="text-sm font-normal text-white tracking-wide">
                {errorMessage}
              </p>
            </div>

            <div className="flex justify-end items-end pb-4 pr-4">
              <Link href="/" className="mt-4">
                <SecondaryButton>Go Home</SecondaryButton>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Play;
