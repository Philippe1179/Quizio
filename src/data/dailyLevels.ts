// Which daily question fills each spot, from easiest to hardest. Numbers are the
// ends of the ids in dailyQuestions.ts. Day N uses entry N of each list, looping.
// Don't reorder these: past quizzes would change. Add new entries at the end, and
// before the list first loops (the shortest runs to May 4, 2027). Questions
// with a wrong or disputed answer are left out.
export const DAILY_LEVELS: readonly (readonly string[])[] = [
  `
    102 052 086 179 175 074 246 030 137 108 112 010 009 035 094 245 104 032
    261 269 194 240 142 249 266 185 181 195 241 157 151 265 254 114 285 289
    073 260 126 143 277 263 075 199 243 008 122 042 296 154 262 171 121 128
    135 081 069 231 022 067 198 115 116 095 259 063 244 247
    324 309 365 310 332 311 320 336 369 323 361 326 307 366 341 364 308 339
    355 362 328 312 353 335 344 346 330 325 301 363 358 357 318 304 329 345
    343 368 319 349 360 321 337 317 331 367 342 316 348 352 356 334 340 314
    305 303 313 327 354 347 322 302 333 351 315 359 306 338 350
  `,
  `
    036 088 182 054 019 232 193 096 092 155 127 187 098 216 278 107 183 287
    068 034 153 174 018 210 005 267 228 280 097 001 257 013 082 140 033 214
    264 057 066 133 007 014 041 031 043 050 078 168 012 190 065 006 279 209
    111 129 288 062 120 192 207 003 270 238 124 099 178 293 283 117 134 061
    118 189 113 049 103 037 132
    395 408 379 393 386 374 412 376 377 425 380 378 401 422 405 382 394 421
    426 383 381 390 417 423 373 410 402 419 392 389 409 399 418 424 429 416
    372 397 391 387 414 413 384 370 428 407 411 400 375 415 388 396 420 427
    406 398 385 404 371 403
  `,
  `
    273 119 040 016 110 201 144 186 180 211 090 146 164 026 162 080 253 230
    152 109 219 027 131 226 077 060 085 208 029 076 218 139 053 025 148 188
    017 213 038 087 044 136 223 268 237 147 191 071 145 217 046 274 197 170
    015 024 177 271 227 059 284 070 011 173 176 290 196 023 138
    445 437 446 443 463 485 438 470 434 477 482 450 468 448 462 432 447 490
    467 486 475 457 455 481 440 469 488 478 444 480 436 452 461 441 442 458
    460 489 473 483 431 451 484 465 491 454 472 471 433 430 474 456 435 479
    459 449 476 464 453 466 439 487
  `,
  `
    064 141 159 221 156 004 055 056 089 234 292 242 299 222 079 166 300 028
    204 225 276 106 298 150 202 084 058 130 205 251 206 215 200 250 072 051
    229 281 272 100 212 220 256 172 093 083 039 002 203 149 163 248 184 295
    294 101 021 252 258 091
    546 543 542 566 525 529 562 545 537 504 563 519 500 503 501 506 495 548
    517 493 532 510 513 559 515 540 514 557 558 547 533 496 531 520 507 564
    553 541 511 549 528 538 530 535 499 497 523 508 509 554 522 526 536 555
    544 556 518 505 502 551 527 552 512 492 561 524 516 550 494 498 565 534
    539 560 521
  `,
].map((level) => level.trim().split(/\s+/).map((n) => `daily-${n}`));

// The finale for each day, by id from src/lib/finale.ts. The same rule applies.
// This list first loops after March 1, 2027.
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
