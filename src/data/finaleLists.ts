// Answer lists for the daily finale. Every list runs from the answer most
// people would give to the one almost nobody would, because that order decides
// the points. Keep the lists complete: a missing answer is a wrong "no".

// Name | continents | marks | capital(s) | other names
// Continents: A Africa, S Asia, E Europe, N North America, M South America, O Oceania.
//   Countries that sit on two continents carry both letters.
// Marks: L no ocean coast, I island country, U European Union, T NATO.
export const COUNTRY_ROWS = `
United States|N|T|Washington, D.C.|USA, US, America, United States of America
Canada|N|T|Ottawa|
Mexico|N||Mexico City|
France|E|UT|Paris|
United Kingdom|E|IT|London|UK, Great Britain, Britain, England
China|S||Beijing|People's Republic of China
Japan|S|I|Tokyo|
Germany|E|UT|Berlin|
Italy|E|UT|Rome|
Spain|E|UT|Madrid|
Brazil|M||Brasília|
Russia|ES||Moscow|Russian Federation
India|S||New Delhi|
Australia|O||Canberra|
Egypt|AS||Cairo|
South Africa|A||Pretoria/Cape Town/Bloemfontein|
Ireland|E|IU|Dublin|Republic of Ireland
Greece|E|UT|Athens|
Argentina|M||Buenos Aires|
Switzerland|E|L|Bern|
South Korea|S||Seoul|Korea, Republic of Korea
Sweden|E|UT|Stockholm|
Norway|E|T|Oslo|
Portugal|E|UT|Lisbon|
Netherlands|E|UT|Amsterdam|Holland
Nigeria|A||Abuja|
Jamaica|N|I|Kingston|
Cuba|N|I|Havana|
Poland|E|UT|Warsaw|
Turkey|ES|T|Ankara|Türkiye, Turkiye
Ukraine|E||Kyiv|
Thailand|S||Bangkok|
Vietnam|S||Hanoi|Viet Nam
Colombia|M||Bogotá|
Kenya|A||Nairobi|
New Zealand|O|I|Wellington|Aotearoa
Belgium|E|UT|Brussels|
Austria|E|LU|Vienna|
Israel|S||Jerusalem|
Iran|S||Tehran|Islamic Republic of Iran
Iraq|S||Baghdad|
Saudi Arabia|S||Riyadh|
North Korea|S||Pyongyang|DPRK
Philippines|S|I|Manila|
Peru|M||Lima|
Chile|M||Santiago|
Finland|E|UT|Helsinki|
Denmark|E|UT|Copenhagen|
Iceland|E|IT|Reykjavik|
Morocco|A||Rabat|
Afghanistan|S|L|Kabul|
Pakistan|S||Islamabad|
Indonesia|SO|I|Jakarta|
Venezuela|M||Caracas|
Ghana|A||Accra|
Ethiopia|A|L|Addis Ababa|
Madagascar|A|I|Antananarivo|
Costa Rica|N||San José|
Dominican Republic|N|I|Santo Domingo|
Haiti|N|I|Port-au-Prince|
Singapore|S|I|Singapore|
Hungary|E|LUT|Budapest|
Czechia|E|LUT|Prague|Czech Republic
Croatia|E|UT|Zagreb|
Romania|E|UT|Bucharest|
Syria|S||Damascus|
Ecuador|M||Quito|
Panama|NM||Panama City|
Guatemala|N||Guatemala City|
Vatican City|E|L|Vatican City|Vatican, Holy See
Taiwan|S|I|Taipei|Chinese Taipei
Nepal|S|L|Kathmandu|
Bangladesh|S||Dhaka|
Malaysia|S||Kuala Lumpur|
Bolivia|M|L|Sucre/La Paz|
Uruguay|M||Montevideo|
Paraguay|M|L|Asunción|
Bahamas|N|I|Nassau|The Bahamas
Honduras|N||Tegucigalpa|
El Salvador|N||San Salvador|Salvador
Nicaragua|N||Managua|
Algeria|A||Algiers|
Libya|A||Tripoli|
Sudan|A||Khartoum|
Somalia|A||Mogadishu|
Congo|A||Brazzaville|Republic of the Congo, Republic of Congo, Congo Brazzaville, Congo Republic
DR Congo|A||Kinshasa|Democratic Republic of the Congo, Democratic Republic of Congo, DRC, D.R. Congo, DR of Congo, Congo Kinshasa, Congo DR, Zaire
Uganda|A|L|Kampala|
Zimbabwe|A|L|Harare|
Tanzania|A||Dodoma|
Serbia|E|L|Belgrade|
Qatar|S||Doha|
United Arab Emirates|S||Abu Dhabi|UAE, Emirates
Lebanon|S||Beirut|
Jordan|S||Amman|
Kuwait|S||Kuwait City|
Yemen|S||Sana'a|
Sri Lanka|S|I|Colombo/Sri Jayawardenepura Kotte|Ceylon
Cambodia|S||Phnom Penh|Kampuchea
Mongolia|S|L|Ulaanbaatar|
Laos|S|L|Vientiane|Lao
Kazakhstan|SE|L|Astana|
Bulgaria|E|UT|Sofia|
Slovakia|E|LUT|Bratislava|Slovak Republic
Luxembourg|E|LUT|Luxembourg City|
Monaco|E||Monaco|
Fiji|O|I|Suva|
Senegal|A||Dakar|
Cameroon|A||Yaoundé|
Tunisia|A||Tunis|
Angola|A||Luanda|
Rwanda|A|L|Kigali|
Zambia|A|L|Lusaka|
Mali|A|L|Bamako|
Chad|A|L|N'Djamena|
Myanmar|S||Naypyidaw|Burma
Belarus|E|L|Minsk|
Lithuania|E|UT|Vilnius|
Latvia|E|UT|Riga|
Estonia|E|UT|Tallinn|
Slovenia|E|UT|Ljubljana|
Bosnia and Herzegovina|E||Sarajevo|Bosnia, Bosnia Herzegovina
Albania|E|T|Tirana|
Malta|E|IU|Valletta|
Cyprus|ES|IU|Nicosia|
Belize|N||Belmopan|
Trinidad and Tobago|N|I|Port of Spain|Trinidad
Barbados|N|I|Bridgetown|
Papua New Guinea|O|I|Port Moresby|PNG
Georgia|SE||Tbilisi|
Armenia|SE|L|Yerevan|
Azerbaijan|SE|L|Baku|
Uzbekistan|S|L|Tashkent|
Botswana|A|L|Gaborone|
Namibia|A||Windhoek|
Mozambique|A||Maputo|
Ivory Coast|A||Yamoussoukro|Côte d'Ivoire
Niger|A|L|Niamey|
Liberia|A||Monrovia|
Sierra Leone|A||Freetown|
Montenegro|E|T|Podgorica|
North Macedonia|E|LT|Skopje|Macedonia
Moldova|E|L|Chișinău|
Kosovo|E|L|Pristina|
Liechtenstein|E|L|Vaduz|
San Marino|E|L|San Marino|
Andorra|E|L|Andorra la Vella|
Oman|S||Muscat|
Bahrain|S|I|Manama|
Palestine|S||Ramallah|State of Palestine
Maldives|S|I|Malé|The Maldives
Bhutan|S|L|Thimphu|
Guyana|M||Georgetown|
Suriname|M||Paramaribo|
Samoa|O|I|Apia|Western Samoa
Tonga|O|I|Nuku'alofa|
Grenada|N|I|St. George's|
Dominica|N|I|Roseau|
Saint Lucia|N|I|Castries|
Gambia|A||Banjul|The Gambia
Guinea|A||Conakry|
Gabon|A||Libreville|
Togo|A||Lomé|
Benin|A||Porto-Novo|
Burkina Faso|A|L|Ouagadougou|Burkina
Malawi|A|L|Lilongwe|
Mauritius|A|I|Port Louis|
Seychelles|A|I|Victoria|The Seychelles
Eritrea|A||Asmara|
South Sudan|A|L|Juba|
Turkmenistan|S|L|Ashgabat|
Kyrgyzstan|S|L|Bishkek|
Tajikistan|S|L|Dushanbe|
Brunei|S|I|Bandar Seri Begawan|Brunei Darussalam
Antigua and Barbuda|N|I|St. John's|Antigua
Cape Verde|A|I|Praia|Cabo Verde
Mauritania|A||Nouakchott|
Burundi|A|L|Gitega|
Djibouti|A||Djibouti|
Lesotho|A|L|Maseru|
Eswatini|A|L|Mbabane/Lobamba|Swaziland
Central African Republic|A|L|Bangui|CAR
Solomon Islands|O|I|Honiara|The Solomon Islands
Vanuatu|O|I|Port Vila|
Saint Kitts and Nevis|N|I|Basseterre|Saint Kitts
Saint Vincent and the Grenadines|N|I|Kingstown|Saint Vincent
Timor-Leste|S|I|Dili|East Timor
Equatorial Guinea|A||Malabo|
Guinea-Bissau|A||Bissau|
Comoros|A|I|Moroni|The Comoros
Micronesia|O|I|Palikir|Federated States of Micronesia, FSM
Marshall Islands|O|I|Majuro|The Marshall Islands
Palau|O|I|Ngerulmud|
Kiribati|O|I|South Tarawa|
Nauru|O|I|Yaren|
Tuvalu|O|I|Funafuti|
São Tomé and Príncipe|A|I|São Tomé|Sao Tome
`;

// Name | marks | capital
// Marks: C touches Canada by land or water, A Atlantic coast, P Pacific coast, G Gulf coast.
export const STATE_ROWS = `
California|P|Sacramento
Texas|G|Austin
New York|CA|Albany
Florida|AG|Tallahassee
Hawaii|P|Honolulu
Alaska|CP|Juneau
Illinois||Springfield
Georgia|A|Atlanta
Ohio|C|Columbus
Pennsylvania|C|Harrisburg
Washington|CP|Olympia
Michigan|C|Lansing
New Jersey|A|Trenton
Colorado||Denver
Arizona||Phoenix
Nevada||Carson City
Massachusetts|A|Boston
North Carolina|A|Raleigh
Virginia|A|Richmond
Tennessee||Nashville
Louisiana|G|Baton Rouge
Oregon|P|Salem
Alabama|G|Montgomery
Utah||Salt Lake City
Minnesota|C|Saint Paul
Wisconsin||Madison
Maine|CA|Augusta
South Carolina|A|Columbia
Maryland|A|Annapolis
Indiana||Indianapolis
Kentucky||Frankfort
Missouri||Jefferson City
Kansas||Topeka
Mississippi|G|Jackson
Oklahoma||Oklahoma City
Montana|C|Helena
New Mexico||Santa Fe
Connecticut|A|Hartford
Iowa||Des Moines
Idaho|C|Boise
Wyoming||Cheyenne
Arkansas||Little Rock
North Dakota|C|Bismarck
South Dakota||Pierre
Nebraska||Lincoln
Vermont|C|Montpelier
West Virginia||Charleston
New Hampshire|CA|Concord
Rhode Island|A|Providence
Delaware|A|Dover
`;

export const ELEMENTS_BY_FAME = `
Oxygen, Hydrogen, Gold, Carbon, Helium, Silver, Iron, Nitrogen, Copper, Sodium, Calcium, Uranium, Lead, Mercury,
Aluminum, Neon, Potassium, Zinc, Platinum, Chlorine, Titanium, Magnesium, Lithium, Nickel, Tin, Sulfur, Phosphorus,
Silicon, Iodine, Plutonium, Argon, Cobalt, Fluorine, Radium, Boron, Krypton, Xenon, Arsenic, Tungsten, Radon, Chromium,
Beryllium, Manganese, Bromine, Barium, Palladium, Cadmium, Selenium, Einsteinium, Bismuth, Cesium, Francium, Gallium,
Strontium, Zirconium, Vanadium, Antimony, Iridium, Polonium, Americium, Germanium, Rubidium, Curium, Neodymium,
Californium, Thorium, Tennessine, Indium, Osmium, Rhodium, Scandium, Nobelium, Oganesson, Tellurium, Molybdenum,
Thallium, Neptunium, Europium, Astatine, Berkelium, Fermium, Mendelevium, Rutherfordium, Niobium, Tantalum, Yttrium,
Actinium, Ruthenium, Technetium, Copernicium, Bohrium, Moscovium, Livermorium, Nihonium, Dubnium, Seaborgium,
Lawrencium, Rhenium, Hafnium, Lanthanum, Cerium, Promethium, Samarium, Flerovium, Hassium, Roentgenium, Darmstadtium,
Meitnerium, Holmium, Erbium, Terbium, Thulium, Ytterbium, Lutetium, Gadolinium, Dysprosium, Praseodymium, Protactinium
`;

export const PRESIDENTS_BY_FAME = `
George Washington, Abraham Lincoln, Barack Obama, Donald Trump, Joe Biden, John F. Kennedy, Thomas Jefferson,
George W. Bush, Bill Clinton, Ronald Reagan, Franklin D. Roosevelt, Theodore Roosevelt, Richard Nixon, John Adams,
Jimmy Carter, Ulysses S. Grant, Andrew Jackson, George H. W. Bush, Lyndon B. Johnson, Dwight D. Eisenhower,
Harry S. Truman, James Madison, Gerald Ford, Woodrow Wilson, Herbert Hoover, James Monroe, John Quincy Adams,
William Howard Taft, Andrew Johnson, James K. Polk, Grover Cleveland, William McKinley, Calvin Coolidge,
William Henry Harrison, Martin Van Buren, James A. Garfield, Zachary Taylor, Warren G. Harding, John Tyler,
James Buchanan, Rutherford B. Hayes, Benjamin Harrison, Franklin Pierce, Millard Fillmore, Chester A. Arthur
`;

// In the lists below, "=" adds other names for the answer before it.
export const OTHER_LISTS = {
  nba: `Los Angeles Lakers, Chicago Bulls, Golden State Warriors, Boston Celtics, Miami Heat, New York Knicks,
    Dallas Mavericks=Mavs, Cleveland Cavaliers=Cavs, San Antonio Spurs, Houston Rockets, Brooklyn Nets, Philadelphia 76ers=Sixers,
    Los Angeles Clippers, Toronto Raptors, Phoenix Suns, Milwaukee Bucks, Denver Nuggets, Oklahoma City Thunder=OKC=OKC Thunder, Atlanta Hawks,
    Detroit Pistons, Orlando Magic, Portland Trail Blazers=Blazers=Trailblazers, Utah Jazz, Minnesota Timberwolves=Wolves, Indiana Pacers,
    Memphis Grizzlies, Sacramento Kings, Charlotte Hornets, Washington Wizards, New Orleans Pelicans`,
  nfl: `Dallas Cowboys, New England Patriots=Pats, Kansas City Chiefs, Green Bay Packers, Philadelphia Eagles, New York Giants,
    San Francisco 49ers=Niners, Pittsburgh Steelers, Chicago Bears, New York Jets, Miami Dolphins, Buffalo Bills, Baltimore Ravens,
    Seattle Seahawks, Denver Broncos, Detroit Lions, Las Vegas Raiders=Oakland Raiders, Los Angeles Rams, Tampa Bay Buccaneers=Bucs, New Orleans Saints,
    Minnesota Vikings, Cincinnati Bengals, Cleveland Browns, Atlanta Falcons, Los Angeles Chargers=San Diego Chargers, Washington Commanders,
    Carolina Panthers, Indianapolis Colts, Arizona Cardinals, Houston Texans, Tennessee Titans, Jacksonville Jaguars=Jags`,
  mlb: `New York Yankees, Los Angeles Dodgers, Boston Red Sox, Chicago Cubs, New York Mets, Houston Astros, San Francisco Giants,
    Philadelphia Phillies, Atlanta Braves, St. Louis Cardinals, Chicago White Sox, Toronto Blue Jays, Texas Rangers, San Diego Padres,
    Detroit Tigers, Seattle Mariners, Pittsburgh Pirates, Baltimore Orioles, Cincinnati Reds, Los Angeles Angels=Anaheim Angels, Athletics=Oakland Athletics=Oakland As=As,
    Minnesota Twins, Washington Nationals, Kansas City Royals, Milwaukee Brewers, Colorado Rockies, Tampa Bay Rays,
    Arizona Diamondbacks=Dbacks, Miami Marlins=Florida Marlins, Cleveland Guardians=Cleveland Indians`,
  greek: `Alpha, Beta, Omega, Delta, Gamma, Sigma, Pi, Theta, Epsilon, Phi, Kappa, Lambda, Zeta, Chi, Psi, Mu, Omicron, Rho, Iota,
    Eta, Tau, Upsilon, Nu, Xi`,
  zodiac: `Leo, Virgo, Gemini, Scorpio, Libra, Aries, Pisces, Cancer, Taurus, Aquarius, Sagittarius, Capricorn`,
  shakespeare: `Romeo and Juliet, Hamlet, Macbeth, A Midsummer Night's Dream=Midsummer Nights Dream, Othello, Julius Caesar, King Lear=Lear, The Tempest,
    Much Ado About Nothing=Much Ado, Twelfth Night, The Merchant of Venice, The Taming of the Shrew, As You Like It,
    Richard III=Richard 3=Richard the Third, Henry V=Henry 5=Henry the Fifth, Antony and Cleopatra, The Comedy of Errors, A Winter's Tale=The Winters Tale, Henry IV=Henry 4=Henry IV Part 1=Henry IV Part 2=Henry the Fourth,
    Titus Andronicus, Richard II=Richard 2=Richard the Second, Henry VIII=Henry 8=Henry the Eighth, The Merry Wives of Windsor, Love's Labour's Lost=Loves Labors Lost, Measure for Measure,
    All's Well That Ends Well, Coriolanus, Troilus and Cressida, The Two Gentlemen of Verona, Henry VI=Henry 6=Henry VI Part 1=Henry VI Part 2=Henry VI Part 3=Henry the Sixth, Timon of Athens,
    Cymbeline, Pericles=Pericles Prince of Tyre, King John, The Two Noble Kinsmen`,
  olympics: `London, Paris, Tokyo, Los Angeles=LA, Rio de Janeiro=Rio, Beijing, Athens, Atlanta, Sydney, Barcelona, Berlin, Rome, Moscow,
    Seoul, Munich, Mexico City, Montreal, Melbourne, Amsterdam, Stockholm, Helsinki, Antwerp, St. Louis`,
  worldCupHosts: `Brazil, Qatar, United States=USA=US=America, Germany=West Germany, South Africa, Russia, France, Mexico, Italy, England, Spain, Japan,
    Canada, Argentina, South Korea=Korea, Uruguay, Switzerland, Sweden, Chile`,
  bond: `Casino Royale, Skyfall, Goldfinger, No Time to Die, GoldenEye, Dr. No=Doctor No, Spectre, Quantum of Solace, From Russia with Love,
    Live and Let Die, Die Another Day, Moonraker, Octopussy, Diamonds Are Forever, The World Is Not Enough, Tomorrow Never Dies,
    You Only Live Twice, Thunderball, The Spy Who Loved Me, The Man with the Golden Gun, For Your Eyes Only, A View to a Kill,
    Licence to Kill=License to Kill, On Her Majesty's Secret Service, The Living Daylights, Never Say Never Again`,
  provinces: `Ontario, Quebec, British Columbia=BC, Alberta, Nova Scotia, Manitoba, Newfoundland and Labrador=Newfoundland, Saskatchewan,
    Yukon, New Brunswick, Prince Edward Island=PEI, Nunavut, Northwest Territories=NWT`,
};
