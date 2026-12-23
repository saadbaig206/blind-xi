// name | position | rating (game value) | nation | three hints (vague -> specific)
// Edit freely: add a line and the player joins the auction pool.
const RAW = `
Gianluigi Buffon|GK|91|Italy|Kept goal at the very top level into his forties|Won the 2006 World Cup|Cost Juventus a record fee for a keeper when he left Parma
Iker Casillas|GK|90|Spain|A captain who came through his boyhood club's academy|Lifted the World Cup in 2010|Nicknamed a saint by Real Madrid fans
Manuel Neuer|GK|90|Germany|Changed how people think about his position|Won the 2014 World Cup|The most famous "sweeper keeper" at Bayern Munich
Lev Yashin|GK|92|Soviet Union|Played for only one club in his career|Famous for dressing all in dark colours|The only goalkeeper to win the Ballon d'Or
Peter Schmeichel|GK|89|Denmark|Huge presence and famous for starfish saves|Won a European Championship nobody expected his country to win|Captained Manchester United in the 1999 Champions League final
Petr Cech|GK|88|Czech Republic|Later turned to ice hockey|Wore protective headgear after a serious injury|Saved a Robben penalty in the 2012 Champions League final
Alisson Becker|GK|89|Brazil|Moved to England from Italy|Once scored a last-minute header in the league|Liverpool keeper in their 2019 European triumph
Thibaut Courtois|GK|89|Belgium|Stands about two metres tall|Has played for both big Madrid clubs|Man of the match in the 2022 Champions League final
Ederson|GK|86|Brazil|Known for passing range as much as saves|Signed from Benfica in 2017|Won the treble with Manchester City in 2023
Emiliano Martinez|GK|87|Argentina|Spent years going out on loan|A master of penalty shootout mind games|Won the Golden Glove at the 2022 World Cup
Edwin van der Sar|GK|87|Netherlands|Later became a club chief executive|Won the Champions League with two different clubs|Saved Anelka's penalty in Moscow in 2008
Jan Oblak|GK|87|Slovenia|Has captained his club side|Moved to Spain from Benfica|Long-time wall for Atletico Madrid
Gianluigi Donnarumma|GK|88|Italy|Made his senior debut aged 16|Player of the tournament at Euro 2020|Left Milan for Paris on a free transfer
Oliver Kahn|GK|88|Germany|Famous for a fierce temper|Won the Golden Ball at the 2002 World Cup|Bayern captain nicknamed "The Titan"
David de Gea|GK|85|Spain|Famous for saves with his feet|Joined England from Atletico Madrid|A fax machine once stopped his dream transfer
Paolo Maldini|DEF|93|Italy|Spent his whole career at one club|Won five European Cups|His father and son also played for Milan
Franz Beckenbauer|DEF|94|Germany|Won the World Cup as captain and as manager|Made the attacking sweeper role famous|Nicknamed "Der Kaiser"
Virgil van Dijk|DEF|90|Netherlands|Once played in Scotland|Made a then world-record fee for a defender|Captain of Liverpool
Sergio Ramos|DEF|90|Spain|Holds an unwanted record for red cards|Scored more than 100 career goals from the back|Headed a 93rd-minute equaliser in Lisbon
Cafu|DEF|90|Brazil|Played in three straight World Cup finals|Captained his country to the 2002 title|Legendary right back for Roma and Milan
Roberto Carlos|DEF|90|Brazil|Small left back with enormous thighs|Won three Champions Leagues in Spain|Scored an "impossible" swerving free kick against France
Fabio Cannavaro|DEF|89|Italy|Not tall, but brilliant in the air|Captained a World Cup winning side|Defender who won the 2006 Ballon d'Or
Carles Puyol|DEF|89|Spain|Famous for long curly hair|One-club captain|Headed the winner against Germany in the 2010 semi-final
Alessandro Nesta|DEF|89|Italy|Famous for perfectly timed tackles|Left Lazio during a financial crisis|Partnered Maldini at Milan
Franco Baresi|DEF|92|Italy|Missed a penalty in a World Cup final|His shirt number was retired by his club|Milan's number 6 and captain for years
Bobby Moore|DEF|91|England|Pele praised him as a great defender|A West Ham icon|Captain who lifted the 1966 World Cup
Philipp Lahm|DEF|89|Germany|Comfortable at either full back or in midfield|Guardiola called him extraordinarily intelligent|Retired after captaining his country to the 2014 World Cup
Rio Ferdinand|DEF|87|England|Became a TV pundit|Started at West Ham, then Leeds|Partnered Vidic at Manchester United
Nemanja Vidic|DEF|87|Serbia|Known for putting his head where it hurts|Signed from Spartak Moscow|Won the Premier League player of the season as a United centre back
John Terry|DEF|88|England|Led one London club for years|Slipped taking a penalty in Moscow|Chelsea's "Captain, Leader, Legend"
Giorgio Chiellini|DEF|87|Italy|Holds a university degree in business|Was bitten by an opponent at a World Cup|Juventus veteran who lifted Euro 2020
Javier Zanetti|DEF|88|Argentina|Played on past the age of 40|Became vice president of his club|Captained Inter to the 2010 treble
Lilian Thuram|DEF|88|France|His sons became professionals too|France's most capped outfield player for years|Scored his only two international goals in a 1998 World Cup semi-final
Gerard Pique|DEF|87|Spain|Had a spell in England as a youngster|Became a business organiser of tennis and football events|Barcelona centre back and former partner of a pop superstar
Marcelo|DEF|87|Brazil|Famous for his hair and first touch|Attacking left back with five Champions Leagues|Succeeded Roberto Carlos at Real Madrid
Dani Alves|DEF|87|Brazil|Collected more than 40 trophies|Right back who joined from Sevilla|Linked up endlessly with Messi on the right
Ashley Cole|DEF|86|England|Came through at a north London club|His move across London caused a scandal|Often named Cristiano Ronaldo's toughest English opponent
Vincent Kompany|DEF|86|Belgium|Moved into management|Scored a thunderbolt against Leicester in a title race|Manchester City's captain for years
Kalidou Koulibaly|DEF|84|Senegal|Born in France|Became a star in Naples|Captained his country to the 2022 Africa Cup of Nations
Ruben Dias|DEF|87|Portugal|Named England's player of the season in 2021|Came through at Benfica|Defensive leader of City's treble side
William Saliba|DEF|87|France|Loaned out before ever playing for his parent club's first team|Signed from Saint-Etienne|Arsenal's young French centre back
Antonio Rudiger|DEF|86|Germany|Known for a strange high-knee sprint|Won the Champions League with Chelsea|Joined Real Madrid on a free
Marquinhos|DEF|86|Brazil|Arrived in Europe as a teenager at Roma|Has captained his club for years|PSG's long-serving centre back
Trent Alexander-Arnold|DEF|86|England|A right back famous for passing|Took a quick corner that stunned Barcelona|Left Liverpool for Real Madrid
Andrew Robertson|DEF|85|Scotland|Once released by Celtic as a boy|Joined a giant from relegated Hull|Captain of Scotland
Achraf Hakimi|DEF|87|Morocco|Born in Madrid|Scored a cheeky penalty to knock out Spain in 2022|Flying right back for PSG
Joshko Gvardiol|DEF|84|Croatia|Wore a protective mask at a World Cup|Signed from RB Leipzig|Manchester City's Croatian left-sided defender
Kyle Walker|DEF|83|England|Famous for recovery pace|Started at Sheffield United|Right back who won the treble with City
Jordi Alba|DEF|84|Spain|Began as a winger|Scored in the Euro 2012 final|Messi's favourite overlapping left back
Ronald Koeman|DEF|88|Netherlands|A defender who scored like a striker|Won Euro 1988|His free kick won Barcelona their first European Cup
Daniel Passarella|DEF|86|Argentina|Short for a centre back but great in the air|Later managed his national team|Captain who lifted the 1978 World Cup
Pepe|DEF|84|Portugal|Born in Brazil|Played at a European Championship aged 41|Real Madrid's notoriously aggressive centre back
Zinedine Zidane|MID|95|France|His career ended with a red card in a final|Scored twice in a World Cup final with his head|Volleyed a famous winner in Glasgow in 2002
Johan Cruyff|MID|95|Netherlands|Has a turn named after him|Won three Ballon d'Ors|The face of Total Football
Diego Maradona|MID|97|Argentina|Worshipped in Naples|Captained a World Cup winning side|Scored with his hand against England
Andres Iniesta|MID|92|Spain|Finished his career far from Europe|Small, quiet and came from La Masia|Scored the 2010 World Cup final winner
Xavi Hernandez|MID|92|Spain|Later managed the club he grew up at|Metronome who rarely lost the ball|Iniesta's midfield partner
Luka Modric|MID|91|Croatia|Told as a youngster he was too slight|Moved from Tottenham to Spain|Broke the Messi and Ronaldo Ballon d'Or run in 2018
Kevin De Bruyne|MID|90|Belgium|Barely got a chance at Chelsea|Record-level assist numbers in England|Ginger-haired playmaker of Manchester City's great era
Ronaldinho|MID|93|Brazil|Always seemed to be smiling|Applauded by rival fans at the Bernabeu|Lobbed David Seaman at the 2002 World Cup
Kaka|MID|91|Brazil|Recovered from a serious spinal injury as a youth|Last Ballon d'Or winner before the Messi-Ronaldo era|Milan's star of 2007
Andrea Pirlo|MID|90|Italy|Also known for making wine|Once chipped a penalty past England|Deep-lying genius nicknamed "The Architect"
Steven Gerrard|MID|89|England|Never won the English league title|Sparked a comeback from 3-0 down|Liverpool's captain in Istanbul
Frank Lampard|MID|89|England|Started at West Ham|Scored an extraordinary number of goals from midfield|Chelsea's all-time record scorer
Paul Scholes|MID|88|England|Shy, ginger and hated interviews|Came out of retirement|Class of '92 passer with a fierce long shot
N'Golo Kante|MID|89|France|Was playing lower-league football in his twenties|Won back-to-back English titles with different clubs|Famously drove a Mini and always smiled shyly
Patrick Vieira|MID|89|France|Tall, long-legged midfield enforcer|Had famous tunnel arguments with Roy Keane|Captain of Arsenal's Invincibles
Roy Keane|MID|87|Republic of Ireland|Left a World Cup before it started|Famously fierce captain turned pundit|Dragged United past Juventus in 1999
Toni Kroos|MID|89|Germany|Pass accuracy that looked like a machine|Scored twice in two minutes in a 7-1|Retired from Real Madrid after winning a sixth Champions League
Sergio Busquets|MID|88|Spain|His father was a goalkeeper|The quiet pivot|Barcelona's number 5 for over a decade
Yaya Toure|MID|87|Ivory Coast|His brother was also a professional|Once complained about a birthday cake|Scored 20 league goals in a season for City
Claude Makelele|MID|86|France|A defensive role is named after him|Real Madrid were criticised for selling him|Zidane compared losing him to losing the engine
Michel Platini|MID|92|France|Later ran European football|Scored nine goals at a single European Championship|Juventus playmaker with three straight Ballon d'Ors
Zico|MID|91|Brazil|Deadly from free kicks|Nicknamed the "White Pele"|Flamengo's greatest idol
Lothar Matthaus|MID|90|Germany|Played at five World Cups|Won the 1990 Ballon d'Or|Captain of the 1990 world champions
Ruud Gullit|MID|90|Netherlands|Famous for dreadlocks|Coined the phrase "sexy football"|Captain who lifted Euro 1988
Jude Bellingham|MID|89|England|His first club retired his shirt when he was a teenager|Moved to Spain from Dortmund|Celebrates with arms spread wide at the Bernabeu
Rodri|MID|90|Spain|Studied at university while playing|Scored the winner in the 2023 Champions League final|Won the 2024 Ballon d'Or
Bruno Fernandes|MID|87|Portugal|Had spells in Italy before going home|Signed from Sporting in January 2020|Manchester United's captain
Bernardo Silva|MID|87|Portugal|Small, tireless left-footer|Shone at Monaco's 2017 title side|A Guardiola favourite at City
Martin Odegaard|MID|87|Norway|Signed by a giant at 16|Loaned to Real Sociedad and others|Captain of Arsenal
Declan Rice|MID|87|England|Once played friendlies for another country|Lifted a European trophy with West Ham|Arsenal paid over 100 million pounds for him
Pedri|MID|89|Spain|Born on an island|Played a staggering number of games aged 18|Barcelona's Canarian midfield gem
Federico Valverde|MID|88|Uruguay|Nicknamed "The Little Bird"|Can play almost anywhere|Uruguayan engine of Real Madrid
Vitinha|MID|89|Portugal|Had a quiet loan at Wolves|Signed from Porto|Midfield conductor of PSG's 2025 European champions
Florian Wirtz|MID|87|Germany|Came back from a serious knee injury|Starred in an unbeaten Bundesliga season|Joined Liverpool from Leverkusen
David Beckham|MID|88|England|Also a global fashion brand|Sent off at the 1998 World Cup|The most famous right foot from a free kick
Xabi Alonso|MID|87|Spain|Became a title-winning manager|Once scored from inside his own half|Won the Champions League at Liverpool and Madrid
Clarence Seedorf|MID|87|Netherlands|Spoke many languages|Finished his playing days in Brazil|Won the Champions League with three clubs
Pavel Nedved|MID|89|Czech Republic|Tireless with flowing blond hair|Suspended for the 2003 Champions League final|Juventus winger who won the Ballon d'Or
Luis Figo|MID|90|Portugal|A pig's head was thrown at him|Left Barcelona for the arch rival|Won the 2000 Ballon d'Or
Cesc Fabregas|MID|87|Spain|A teenage captain-in-waiting in London|Assisted the 2010 World Cup winning goal|Came home to Barcelona from Arsenal, then went to Chelsea
Juan Roman Riquelme|MID|86|Argentina|A classic slow, elegant number 10|Led Villarreal to a Champions League semi-final|Boca Juniors idol
Lionel Messi|FWD|98|Argentina|Needed growth treatment as a child|Scored over 90 goals in one calendar year|Finally won the World Cup in 2022
Cristiano Ronaldo|FWD|97|Portugal|Born on an island|Top scorer in Champions League history|His celebration is shouted around the world
Pele|FWD|98|Brazil|Spent most of his career at one home club|Scored in a World Cup final at 17|Won three World Cups
Ronaldo Nazario|FWD|95|Brazil|Came back from terrible knee injuries|Sported a bizarre haircut in a final he won|Called "O Fenomeno"
Thierry Henry|FWD|93|France|Began as a winger|Has a statue outside a north London stadium|Arsenal's all-time top scorer
Kylian Mbappe|FWD|93|France|Scored in a World Cup final as a teenager|Hit a hat-trick in a final and still lost|Left Paris for Madrid in 2024
Erling Haaland|FWD|93|Norway|His father played in England|Once scored nine goals in an under-20 World Cup match|Smashed the Premier League season scoring record
Neymar|FWD|90|Brazil|A YouTube-era showman from Santos|Led a 6-1 comeback|The most expensive transfer of all time in 2017
Robert Lewandowski|FWD|91|Poland|Scored five goals in nine minutes|Scored four in a semi-final against Real Madrid|Broke Gerd Muller's single-season Bundesliga record
Luis Suarez|FWD|90|Uruguay|Has been banned for biting|Used his hand on the line at a World Cup|Formed a famous front three with Messi and Neymar
Zlatan Ibrahimovic|FWD|90|Sweden|Holds a black belt in taekwondo|Talks about himself in the third person|Scored a 30-yard overhead kick against England
Karim Benzema|FWD|91|France|Spent years in a superstar's shadow|Hit a hat-trick against PSG in minutes|Won the 2022 Ballon d'Or
Harry Kane|FWD|91|England|Had several loans before breaking through|His country's record goalscorer|Left Tottenham for Bayern
Mohamed Salah|FWD|90|Egypt|Barely played at Chelsea|Injured early in the 2018 Champions League final|Liverpool's Egyptian King
Sadio Mane|FWD|88|Senegal|Scored a hat-trick in under three minutes|Scored the penalty that won his nation's first AFCON|Liverpool winger who moved to Bayern
Wayne Rooney|FWD|89|England|Burst onto the scene at 16 with a long-range stunner|Scored an overhead kick in a Manchester derby|Manchester United's record scorer
Sergio Aguero|FWD|89|Argentina|Retired because of a heart problem|Once married into Maradona's family|Scored the most dramatic title-winning goal in Premier League history
Didier Drogba|FWD|88|Ivory Coast|Credited with helping pause a civil war|Scored in almost every final he played|Headed the equaliser and hit the winning penalty in the 2012 Champions League final
Samuel Eto'o|FWD|89|Cameroon|Later led his country's football federation|Won back-to-back trebles with two clubs|Scored in the 2006 and 2009 Champions League finals
Marco van Basten|FWD|92|Netherlands|Ankle injuries ended his career early|Scored a legendary volley in a 1988 final|Won three Ballon d'Ors at Milan
Alfredo Di Stefano|FWD|94|Argentina|Represented more than one national team|Scored in five straight European Cup finals|The founding legend of Real Madrid
Ferenc Puskas|FWD|93|Hungary|Built like a barrel, with a magic left foot|The award for best goal is named after him|The "Galloping Major"
Eusebio|FWD|92|Portugal|Born in Mozambique|Top scorer at the 1966 World Cup|Benfica's "Black Panther"
Gerd Muller|FWD|91|Germany|Short, stocky and lethal in the box|Scored the 1974 World Cup winner|Nicknamed "Der Bomber"
George Best|FWD|92|Northern Ireland|Never played at a World Cup|Lived as famously off the pitch as on it|United's "fifth Beatle"
Raul Gonzalez|FWD|88|Spain|Kissed his ring after scoring|Moved to Schalke late on|Real Madrid's iconic number 7
Andriy Shevchenko|FWD|89|Ukraine|Later coached his national team|Scored the winning penalty in the 2003 Champions League final|Won the 2004 Ballon d'Or
Antoine Griezmann|FWD|88|France|Rejected by French academies as a boy|Announced a transfer decision with a TV documentary|Atletico Madrid's record scorer
Vinicius Junior|FWD|90|Brazil|Mocked for his finishing when he first arrived|Scored in two Champions League finals|Real Madrid's dancing left winger
Lamine Yamal|FWD|91|Spain|Born in 2007|Scored a wonder goal in a Euro semi-final aged 16|Barcelona's teenage right winger
Ousmane Dembele|FWD|90|France|Comfortable with either foot|Injuries dogged his years at Barcelona|Won the 2025 Ballon d'Or
Arjen Robben|FWD|89|Netherlands|Everyone knew his move and nobody stopped it|Scored the winner in the 2013 Champions League final|Bald left-footer cutting in for Bayern
Gareth Bale|FWD|87|Wales|Started as a left back|Scored a spectacular overhead kick in a final|Famous for loving golf
Son Heung-min|FWD|87|South Korea|Two-footed and always smiling|Won a Puskas Award for a solo run|Lifted the 2025 Europa League as Tottenham captain
Eden Hazard|FWD|88|Belgium|His brothers also played professionally|Low centre of gravity, magical dribbler|Shone at Chelsea, struggled at Madrid
Dennis Bergkamp|FWD|89|Netherlands|Had a famous fear of flying|Scored a last-minute masterpiece against Argentina|Arsenal's ice-cool number 10
Francesco Totti|FWD|89|Italy|Spent 25 seasons at one club|Won the 2006 World Cup|The eternal captain of Roma
Roberto Baggio|FWD|90|Italy|A Buddhist with a famous ponytail|Missed the decisive penalty in a World Cup final|Nicknamed "The Divine Ponytail"
Romario|FWD|90|Brazil|Claimed he scored 1,000 goals|Later became a politician|Star of the 1994 World Cup
Julian Alvarez|FWD|86|Argentina|Nicknamed "The Spider"|Won the World Cup and a treble within a year|Left City for Atletico Madrid
Bukayo Saka|FWD|87|England|Started out at left back|Came back strongly after a final penalty miss|Arsenal's homegrown right winger
`;

export const PLAYERS = RAW.trim().split('\n').map((line, id) => {
  const [name, pos, rating, nation, ...hints] = line.split('|');
  return { id, name, pos, rating: Number(rating), nation, hints };
});
