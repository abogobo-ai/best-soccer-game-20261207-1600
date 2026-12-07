// Shared numbers for Floodlight Derby: canvas size, pitch geometry, team identities and
// match tuning. Everything else in game/src reads its dimensions from here so the pitch,
// the players and the scoreboard can never disagree about where the lines are.
export const PITCH = {
  left: 110,
  top: 140,
  right: 1170,
  bottom: 724,
  get width() { return this.right - this.left; },
  get height() { return this.bottom - this.top; },
  get centreX() { return (this.left + this.right) / 2; },
  get centreY() { return (this.top + this.bottom) / 2; },
};

export const CANVAS = { width: 1280, height: 800, scoreboardHeight: 64 };

export const GOAL = { mouthHalf: 74, depth: 30, postRadius: 5 };

export const TEAMS = {
  home: {
    id: 'home',
    name: 'Emberton Rovers',
    short: 'EMB',
    shirt: '#f6a21c',
    stripe: '#191919',
    shorts: '#191919',
    socks: '#f6a21c',
    skin: '#e8b98a',
    attacksRight: true,
  },
  away: {
    id: 'away',
    name: 'Kestrel Harbour',
    short: 'KES',
    shirt: '#0f7f8c',
    stripe: '#ffffff',
    shorts: '#ffffff',
    socks: '#0f7f8c',
    skin: '#8a5a3b',
    attacksRight: false,
  },
};

export const MATCH = {
  durationSeconds: 90,        // real seconds on the clock; shown scaled to 90 match minutes
  goalCelebrationSeconds: 3,  // how long the GOAL banner and confetti stay up
  kickoffPauseSeconds: 1.2,   // freeze at the centre spot before play resumes
  playersPerTeam: 5,          // goalkeeper plus four outfield players
};

export const TUNING = {
  playerRadius: 13,
  ballRadius: 8,
  walkSpeed: 168,
  sprintSpeed: 258,
  dribbleSpeed: 196,
  ballFriction: 1.15,         // exponential velocity decay per second while rolling
  passSpeed: 560,
  shotMinSpeed: 520,
  shotMaxSpeed: 1060,
  crossbarHeight: 44,         // a shot crossing the line above this z goes over the bar
  stealDistance: 17,          // a defender this close to the carrier knocks the ball loose
  pickupDistance: 20,         // a player this close to a slow loose ball takes possession
};
