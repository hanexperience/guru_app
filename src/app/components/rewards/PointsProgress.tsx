"use client";

import Leaderboard from '../LeaderBoard';


export function PointsProgress() {
  return (
    <div className="bg-white p-6 rounded-lg">

                    <Leaderboard limit={8} />
      {/* TODO: Add your progress logic here */}
      <p className="text-gray-500">Points Progress Coming Soon...</p>
    </div>
  );
}
