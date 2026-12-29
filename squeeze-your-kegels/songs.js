/* Charts for silent videos that you pair with TikTok's official 60-second sounds.
   offset = seconds from the start of the sound to beat 0. Tempo and offset were measured from the sounds.
   rounds = the beat each round starts on, end = the beat the scorecard appears on. */
const SONGS = {
  dust: { title: 'ANOTHER ONE BITES THE DUST / QUEEN', bpm: 109.94, offset: .35, end: 98, theme: 0, rounds: [0, 16, 32, 48, 64, 80],
    flicks: [4, 6, 8, 10, 12, 13, 14, 16, 17, 18, 20, 21, 22, 24, 25, 26, 36, 38, 40, 42, 44, 46, 48, 50, 52, 64, 65, 66, 68, 69, 70, 72, 73, 74, 84, 85, 86], holds: [[28, 4], [56, 6], [76, 5], [88, 7]],
    banners: [[4.3, 7.6, '5 LIVES', 'MISS = LOSE ONE'], [16, 19, 'FEEL THAT', 'BASS LINE'], [40, 44, 'TRY THIS', 'ON THE BUS'], [64, 67, 'IN THREES!'], [71, 75, 'KEEP A', 'STRAIGHT FACE'], [83, 86.8, 'LAST ROUND']] },
  alive: { title: "STAYIN' ALIVE / BEE GEES", bpm: 103.65, offset: .16, end: 92, theme: 5, rounds: [0, 16, 32, 49, 65, 77],
    flicks: [5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 41, 43, 45, 47, 58, 60, 62, 65, 66, 67, 68, 73, 74, 75, 76], holds: [[33, 5], [49, 6], [79, 10]],
    banners: [[4.3, 7.6, '5 LIVES', 'MISS = LOSE ONE'], [16.5, 19.5, 'NOW WALK', 'WITH IT'], [41, 45, 'TRY THIS', 'ON THE BUS'], [62.5, 65, 'FOUR FAST!'], [69.3, 72.7, 'KEEP A', 'STRAIGHT FACE'], [77, 79, 'BIG FINISH']] },
  gimme: { title: 'GIMME! GIMME! GIMME! / ABBA', bpm: 119.34, offset: .195, end: 106, theme: 3, rounds: [0, 24, 40, 56, 76, 94],
    flicks: [4, 6, 8, 10, 24, 25, 26, 30, 32, 34, 36, 40, 41, 42, 46, 48, 50, 52, 76, 78, 80, 82, 85, 86, 88, 89, 91, 92], holds: [[12, 9], [56, 6], [65, 7], [96, 8]],
    banners: [[4.3, 7.6, '5 LIVES', 'MISS = LOSE ONE'], [10.2, 12, 'BIG ONE NOW'], [23, 26.8, 'THREE', 'QUICK ONES'], [32, 36, 'TRY THIS', 'ON THE BUS'], [46, 50, 'KEEP A', 'STRAIGHT FACE'], [84, 87, 'FASTER!'], [94, 96, 'LAST ONE']] },
  hammer: { title: "U CAN'T TOUCH THIS / MC HAMMER", bpm: 133.37, offset: .195, end: 118, theme: 1, rounds: [0, 20, 36, 64, 84, 100],
    flicks: [5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 40, 42, 44, 46, 48, 50, 52, 67, 68, 69, 70, 76, 78, 80, 82, 84, 86, 101, 103, 105], holds: [[28, 5], [54, 8], [88, 8], [108, 8]],
    banners: [[4.3, 8, '5 LIVES', 'MISS = LOSE ONE'], [20, 23, 'FASTER!'], [33, 36.5, 'STOP!', 'LET IT DROP', true], [42, 47, 'TRY THIS', 'ON THE BUS'], [64, 67, 'FOUR FAST!'], [77, 82, 'KEEP A', 'STRAIGHT FACE'], [100, 103, 'LAST ROUND']] },
  push: { title: 'PUSH IT / SALT-N-PEPA', bpm: 127.18, offset: .383, end: 115, theme: 4, rounds: [0, 20, 36, 52, 68, 88],
    flicks: [5, 6, 9, 10, 13, 14, 17, 18, 21, 22, 25, 26, 29, 30, 46, 48, 50, 62, 64, 66, 68, 69, 70, 72, 73, 74, 76, 77, 78, 80, 81, 82, 89, 90, 93, 94, 97, 98], holds: [[36, 7], [53, 7], [103, 9]],
    banners: [[4.3, 7.6, '5 LIVES', 'MISS = LOSE ONE'], [8.2, 12.5, "DON'T PUSH IT", 'SQUEEZE IT'], [21, 25, 'TRY THIS', 'ON THE BUS'], [33, 36, 'NOW HOLD'], [67, 70, 'IN THREES!'], [83, 87.5, 'KEEP A', 'STRAIGHT FACE'], [99.5, 103, 'LAST ONE']] },
};
