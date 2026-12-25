// Which daily question fills each spot, from easiest to hardest. Numbers are the
// ends of the ids in dailyQuestions.ts. Day N uses entry N of each list, looping.
// Don't reorder these: past quizzes would change. Add new entries at the end, and
// before the list first loops (the shortest runs to February 25, 2027). Questions
// with a wrong or disputed answer are left out.
export const DAILY_LEVELS: readonly (readonly string[])[] = [
  `
    102 052 086 179 175 074 246 030 137 108 112 010 009 035 094 245 104 032
    261 269 194 240 142 249 266 185 181 195 241 157 151 265 254 114 285 289
    073 260 126 143 277 263 075 199 243 008 122 042 296 154 262 171 121 128
    135 081 069 231 022 067 198 115 116 095 259 063 244 247
  `,
  `
    036 088 182 054 019 232 193 096 092 155 127 187 098 216 278 107 183 287
    068 034 153 174 018 210 005 267 228 280 097 001 257 013 082 140 033 214
    264 057 066 133 007 014 041 031 043 050 078 168 012 190 065 006 279 209
    111 129 288 062 120 192 207 003 270 238 124 099 178 293 283 117 134 061
    118 189 113 049 103 037 132
  `,
  `
    273 119 040 016 110 201 144 186 180 211 090 146 164 026 162 080 253 230
    152 109 219 027 131 226 077 060 085 208 029 076 218 139 053 025 148 188
    017 213 038 087 044 136 223 268 237 147 191 071 145 217 046 274 197 170
    015 024 177 271 227 059 284 070 011 173 176 290 196 023 138
  `,
  `
    064 141 159 221 156 004 055 056 089 234 292 242 299 222 079 166 300 028
    204 225 276 106 298 150 202 084 058 130 205 251 206 215 200 250 072 051
    229 281 272 100 212 220 256 172 093 083 039 002 203 149 163 248 184 295
    294 101 021 252 258 091
  `,
].map((level) => level.trim().split(/\s+/).map((n) => `daily-${n}`));

// The finale for each day, by id from src/lib/finale.ts. The same rule applies.
// This list first loops after March 4, 2027.
export const FINALE_ORDER: readonly string[] = `
  landlocked country-E capital-B state-M element-S nba
  country-S presidents-died element-B country-in-E country-L capital-in-S
  states-atlantic country-M presidents-early elements-one-letter country-in-O country-B
  capital-in-N provinces element-A country-P states-two-words nato
  borders-brazil capital-in-E bond element-T country-N islands
  shakespeare states-canada country-K capital-S element-P country-in-A
  borders-russia greek element-R borders-china capital-M state-capitals
  olympics country-in-M country-G element-C country-T capital-P
  world-cup country-in-N states-end-a country-U element-N zodiac
  country-I capital-T eu elements-gas country-C mlb
  state-N borders-germany capital-in-A country-in-S elements-not-ium nfl
  country-A
`.trim().split(/\s+/);
