/**
 * Daily Saint Quiz content (1.3.1). Each saint has a short introduction and five questions.
 * Facts are written in our own words from the sources listed on each saint (Vatican documents and
 * audiences, the Catechism of the Catholic Church, and established lives of the saints).
 */

export interface QuizQuestion { q: string; options: [string, string, string, string]; answer: number; note: string }
export interface QuizSaint { id: string; name: string; years: string; intro: string; source: string; questions: QuizQuestion[] }

const Q = (q: string, options: [string, string, string, string], answer: number, note: string): QuizQuestion => ({ q, options, answer, note });

export const QUIZ_SAINTS: QuizSaint[] = [
  {
    id: 'peter', name: 'St Peter', years: '1st century',
    intro: 'A fisherman from Galilee whom Jesus called to be the rock on which he would build his Church.',
    source: 'Matthew 16:18; John 21; Acts 2; Benedict XVI, General Audience, 17 May 2006.',
    questions: [
      Q('What was Peter\'s name before Jesus renamed him?', ['Simon', 'Saul', 'Levi', 'Nathanael'], 0, 'He was Simon, son of John, and Jesus gave him the name Cephas, or Peter, meaning rock.'),
      Q('What work did Peter do before he followed Jesus?', ['Tax collector', 'Fisherman', 'Tentmaker', 'Carpenter'], 1, 'Peter and his brother Andrew were fishermen on the Sea of Galilee.'),
      Q('Who was Peter\'s brother, also an apostle?', ['James', 'John', 'Andrew', 'Philip'], 2, 'Andrew brought his brother Simon to Jesus.'),
      Q('In which city did Peter give his life as a martyr?', ['Jerusalem', 'Antioch', 'Alexandria', 'Rome'], 3, 'Peter was martyred in Rome, where his tomb lies beneath St Peter\'s Basilica.'),
      Q('What did Jesus say he would give Peter?', ['The keys of the kingdom of heaven', 'A crown of gold', 'A new boat', 'A scroll of the Law'], 0, 'In Matthew 16:19 Jesus promises Peter the keys of the kingdom of heaven.'),
    ],
  },
  {
    id: 'paul', name: 'St Paul', years: 'c. AD 5 to c. 67',
    intro: 'Once a persecutor of Christians, Paul met the risen Jesus on the road to Damascus and became the apostle to the nations.',
    source: 'Acts 9 and 22; Benedict XVI, General Audience, 25 October 2006.',
    questions: [
      Q('What was Paul\'s Hebrew name?', ['Silas', 'Saul', 'Stephen', 'Simeon'], 1, 'He was known as Saul before his missionary journeys.'),
      Q('In which city was Paul born?', ['Jerusalem', 'Damascus', 'Tarsus', 'Corinth'], 2, 'Paul was born in Tarsus in Cilicia and was a Roman citizen.'),
      Q('Where was Paul travelling when he met the risen Jesus?', ['To Damascus', 'To Rome', 'To Athens', 'To Antioch'], 0, 'A light from heaven shone around him on the road to Damascus.'),
      Q('What was Paul\'s trade?', ['Fishing', 'Tentmaking', 'Tax collecting', 'Farming'], 1, 'Paul worked as a tentmaker to support himself while he preached.'),
      Q('How did Paul die, according to tradition?', ['He was stoned', 'He was crucified', 'He was beheaded in Rome', 'He died at sea'], 2, 'As a Roman citizen, Paul was beheaded rather than crucified, in Rome under Nero.'),
    ],
  },
  {
    id: 'patrick', name: 'St Patrick', years: '5th century',
    intro: 'The missionary bishop who brought the Gospel to Ireland and is honoured as its patron.',
    source: 'St Patrick, Confessio; feast 17 March in the Roman calendar.',
    questions: [
      Q('Where was Patrick born?', ['Ireland', 'Britain', 'Gaul', 'Rome'], 1, 'Patrick was born in Roman Britain, in a village he calls Bannavem Taburniae.'),
      Q('What happened to Patrick as a teenager?', ['He was taken to Ireland as a slave', 'He became a Roman soldier', 'He sailed to Egypt', 'He was made a bishop'], 0, 'Raiders carried him off to Ireland, where he herded animals for six years.'),
      Q('In his Confessio, what does Patrick say he did while minding flocks?', ['Wrote letters', 'Prayed many times a day', 'Built churches', 'Learned Greek'], 1, 'He prayed often through the day and night, and his faith grew.'),
      Q('Which plant is Patrick said to have used to teach about the Holy Trinity?', ['Rose', 'Lily', 'Shamrock', 'Olive branch'], 2, 'Tradition says he used the three-leaved shamrock to explain three Persons in one God.'),
      Q('On which date is St Patrick\'s feast kept?', ['1 February', '17 March', '25 March', '1 November'], 1, 'His feast falls on 17 March, the day of his death.'),
    ],
  },
  {
    id: 'benedict', name: 'St Benedict of Nursia', years: 'c. 480 to 547',
    intro: 'The father of Western monasticism, whose Rule shaped religious life across Europe. Patron of Europe.',
    source: 'St Gregory the Great, Dialogues, Book II; Paul VI, Pacis Nuntius (1964).',
    questions: [
      Q('Where was Benedict born?', ['Rome', 'Nursia', 'Subiaco', 'Monte Cassino'], 1, 'Benedict was born in Nursia, in the hills of central Italy.'),
      Q('Where did Benedict go as a young man to study?', ['Rome', 'Athens', 'Alexandria', 'Carthage'], 0, 'He was sent to Rome to study, but left because of the life he saw there.'),
      Q('Which monastery did Benedict found on a hilltop between Rome and Naples?', ['Cluny', 'Monte Cassino', 'Bobbio', 'Fulda'], 1, 'Monte Cassino became the mother house of the Benedictines.'),
      Q('What is the name of the guide for monks that Benedict wrote?', ['The Rule', 'The Confessions', 'The Imitation', 'The Exercises'], 0, 'The Rule of St Benedict balances prayer, work and community life.'),
      Q('Who was Benedict\'s twin sister, also a saint?', ['Clare', 'Scholastica', 'Gertrude', 'Bridget'], 1, 'St Scholastica led a community of nuns near Monte Cassino.'),
    ],
  },
  {
    id: 'francis', name: 'St Francis of Assisi', years: '1181 or 1182 to 1226',
    intro: 'The son of a rich cloth merchant who embraced poverty and founded the Friars Minor.',
    source: 'Thomas of Celano, Life of St Francis; St Bonaventure, Major Legend; feast 4 October.',
    questions: [
      Q('In which Italian town was Francis born?', ['Siena', 'Assisi', 'Florence', 'Padua'], 1, 'Francis was born in Assisi in Umbria.'),
      Q('What did Francis\'s father do for a living?', ['He was a cloth merchant', 'He was a fisherman', 'He was a knight', 'He was a priest'], 0, 'Pietro di Bernardone was a wealthy cloth merchant.'),
      Q('What did the voice from the cross at San Damiano tell Francis to do?', ['Go to Rome', 'Rebuild my church', 'Write a book', 'Sail to the Holy Land'], 1, 'Francis first took this literally and repaired the little chapel.'),
      Q('What is the name of Francis\'s song of praise to God through creation?', ['The Canticle of the Creatures', 'The Magnificat', 'The Te Deum', 'The Stabat Mater'], 0, 'It praises God through Brother Sun, Sister Moon and all creatures.'),
      Q('What did Francis receive on Mount La Verna in 1224?', ['A bishop\'s ring', 'The stigmata', 'A papal letter', 'A vision of St Peter'], 1, 'He received the wounds of Christ, the stigmata, while praying.'),
    ],
  },
  {
    id: 'clare', name: 'St Clare of Assisi', years: '1193 or 1194 to 1253',
    intro: 'A noblewoman of Assisi who followed Francis and founded the Poor Ladies, now called the Poor Clares.',
    source: 'Legend of St Clare; Benedict XVI, General Audience, 15 September 2010.',
    questions: [
      Q('Whose preaching inspired Clare to leave her wealthy home?', ['St Dominic', 'St Francis of Assisi', 'St Bernard', 'St Anthony'], 1, 'Clare heard Francis preach and chose a life of poverty.'),
      Q('On which night did Clare leave home to join Francis?', ['Christmas night', 'Easter night', 'Palm Sunday night', 'Midsummer night'], 2, 'On Palm Sunday night in 1212 she left her family\'s house.'),
      Q('What are the nuns who follow Clare\'s way of life called?', ['Carmelites', 'Poor Clares', 'Ursulines', 'Visitandines'], 1, 'The Order of Poor Ladies became known as the Poor Clares.'),
      Q('What did Clare hold up at the window when soldiers attacked San Damiano?', ['A sword', 'The Blessed Sacrament', 'A candle', 'A banner'], 1, 'Tradition says the attackers fled when she showed them the Eucharist.'),
      Q('Clare was the first woman to do what?', ['Write a Rule for women religious', 'Become a bishop', 'Preach in St Peter\'s', 'Found a university'], 0, 'Her Rule, approved in 1253, was the first written by a woman for women.'),
    ],
  },
  {
    id: 'dominic', name: 'St Dominic', years: 'c. 1170 to 1221',
    intro: 'A Spanish priest who founded the Order of Preachers, known as the Dominicans.',
    source: 'Jordan of Saxony, Libellus; Benedict XVI, General Audience, 3 February 2010.',
    questions: [
      Q('In which country was Dominic born?', ['Italy', 'France', 'Spain', 'Portugal'], 2, 'Dominic was born at Caleruega in Castile, Spain.'),
      Q('What is the order Dominic founded called?', ['Order of Preachers', 'Society of Jesus', 'Order of Friars Minor', 'Order of St Augustine'], 0, 'The Order of Preachers is commonly called the Dominicans.'),
      Q('In which region of southern France did Dominic begin preaching?', ['Brittany', 'Languedoc', 'Normandy', 'Provence only'], 1, 'He preached in Languedoc among the Albigensians, or Cathars.'),
      Q('In which city did Dominic die in 1221?', ['Rome', 'Madrid', 'Bologna', 'Paris'], 2, 'He died in Bologna, where his tomb is in the Basilica of San Domenico.'),
      Q('Which prayer is traditionally linked with St Dominic?', ['The Angelus', 'The Rosary', 'The Stations of the Cross', 'The Divine Mercy Chaplet'], 1, 'Tradition holds that Mary gave the Rosary to Dominic, and Dominicans spread it widely.'),
    ],
  },
  {
    id: 'aquinas', name: 'St Thomas Aquinas', years: '1225 to 1274',
    intro: 'A Dominican friar and one of the greatest teachers of the Church, called the Angelic Doctor.',
    source: 'Benedict XVI, General Audiences, 2 to 23 June 2010; feast 28 January.',
    questions: [
      Q('Which religious order did Thomas join?', ['Franciscans', 'Dominicans', 'Benedictines', 'Jesuits'], 1, 'Thomas joined the Order of Preachers against his family\'s wishes.'),
      Q('What is the name of Thomas\'s great summary of theology?', ['Summa Theologiae', 'Confessions', 'City of God', 'Spiritual Exercises'], 0, 'The Summa Theologiae is his best-known work.'),
      Q('Which teacher of Thomas was known as Albert the Great?', ['St Albert', 'St Bonaventure', 'St Anselm', 'St Bede'], 0, 'St Albert the Great taught Thomas in Paris and Cologne.'),
      Q('What title is given to Thomas Aquinas?', ['Seraphic Doctor', 'Angelic Doctor', 'Honey-tongued Doctor', 'Universal Doctor'], 1, 'He is called the Angelic Doctor, Doctor Angelicus.'),
      Q('Where was Thomas travelling when he fell ill and died in 1274?', ['To the Council of Lyon', 'To Rome for a synod', 'To Spain', 'To the Holy Land'], 0, 'He died at Fossanova on his way to the Second Council of Lyon.'),
    ],
  },
  {
    id: 'ignatius', name: 'St Ignatius of Loyola', years: '1491 to 1556',
    intro: 'A Basque soldier whose conversion led him to found the Society of Jesus.',
    source: 'A Pilgrim\'s Journey (Ignatius\'s autobiography); Benedict XVI, General Audience, 2 February 2011.',
    questions: [
      Q('What was Ignatius before his conversion?', ['A soldier', 'A merchant', 'A sailor', 'A lawyer'], 0, 'Ignatius was a soldier in the service of the Duke of N\u00e1jera.'),
      Q('Where was Ignatius wounded by a cannonball in 1521?', ['Pamplona', 'Rome', 'Paris', 'Barcelona'], 0, 'His leg was broken while defending Pamplona.'),
      Q('What did Ignatius read while recovering that changed his life?', ['Lives of Christ and of the saints', 'Roman history', 'Books of poetry', 'Law books'], 0, 'With no books of chivalry at hand, he read a life of Christ and lives of the saints.'),
      Q('What is the name of the prayer guide Ignatius wrote?', ['Spiritual Exercises', 'The Interior Castle', 'Introduction to the Devout Life', 'Dark Night'], 0, 'The Spiritual Exercises guide a retreat of prayer and discernment.'),
      Q('What is the Society of Jesus commonly called?', ['Jesuits', 'Dominicans', 'Franciscans', 'Redemptorists'], 0, 'The members of the Society of Jesus are known as Jesuits.'),
    ],
  },
  {
    id: 'xavier', name: 'St Francis Xavier', years: '1506 to 1552',
    intro: 'One of the first Jesuits and a great missionary to India, Southeast Asia and Japan. Patron of the missions.',
    source: 'Benedict XVI, General Audience, 11 May 2011; Pius XI, Rerum Ecclesiae; feast 3 December.',
    questions: [
      Q('In which region was Francis Xavier born?', ['Navarre', 'Sicily', 'Bavaria', 'Flanders'], 0, 'He was born at the castle of Xavier in Navarre, in northern Spain.'),
      Q('Where did Francis Xavier meet Ignatius of Loyola?', ['At the University of Paris', 'In Rome', 'In Lisbon', 'In Goa'], 0, 'They were fellow students in Paris, and Xavier became one of the first companions.'),
      Q('In which Indian city did Francis Xavier begin his mission in Asia in 1542?', ['Goa', 'Delhi', 'Calcutta', 'Madras'], 0, 'He arrived in Goa in 1542 and preached along the coasts of India.'),
      Q('Which country did Francis Xavier reach in 1549?', ['China', 'Japan', 'Persia', 'Ethiopia'], 1, 'He landed in Japan in 1549 and founded the first Christian communities there.'),
      Q('Where did Francis Xavier die in 1552?', ['On the island of Shangchuan, off China', 'In Goa', 'In Lisbon', 'In Rome'], 0, 'He died on Shangchuan while waiting to enter mainland China.'),
    ],
  },
  {
    id: 'teresa-avila', name: 'St Teresa of \u00c1vila', years: '1515 to 1582',
    intro: 'A Spanish Carmelite nun who renewed her order and wrote classic works on prayer. A Doctor of the Church.',
    source: 'Paul VI, homily of 27 September 1970; Teresa of \u00c1vila, Life.',
    questions: [
      Q('In which country was Teresa born?', ['Spain', 'Italy', 'France', 'Portugal'], 0, 'Teresa was born in \u00c1vila, Spain.'),
      Q('Which order did Teresa enter?', ['Carmelite', 'Dominican', 'Benedictine', 'Franciscan'], 0, 'She entered the Carmelite Convent of the Incarnation in \u00c1vila.'),
      Q('Who worked with Teresa to renew the Carmelite friars?', ['St John of the Cross', 'St Ignatius', 'St Peter of Alc\u00e1ntara only', 'St Francis Borgia'], 0, 'St John of the Cross helped begin the Discalced Carmelite friars.'),
      Q('Which book by Teresa describes the soul as a castle with many rooms?', ['The Interior Castle', 'The Way of Perfection', 'Story of a Soul', 'The Ascent of Mount Carmel'], 0, 'In The Interior Castle the soul journeys through rooms towards union with God.'),
      Q('What did Pope Paul VI declare Teresa in 1970?', ['A Doctor of the Church', 'Patron of Europe', 'A martyr', 'Co-patron of Rome'], 0, 'She was the first woman named a Doctor of the Church.'),
    ],
  },
  {
    id: 'therese', name: 'St Th\u00e9r\u00e8se of Lisieux', years: '1873 to 1897',
    intro: 'A French Carmelite nun known for her "little way" of trust and love. Patron of the missions and a Doctor of the Church.',
    source: 'John Paul II, Divini Amoris Scientia (1997); Th\u00e9r\u00e8se, Story of a Soul.',
    questions: [
      Q('What is the name of Th\u00e9r\u00e8se\'s autobiography?', ['Story of a Soul', 'The Interior Castle', 'Confessions', 'Revelations'], 0, 'Story of a Soul was written in obedience to her superiors.'),
      Q('At what age did Th\u00e9r\u00e8se enter the Carmel of Lisieux?', ['12', '15', '18', '21'], 1, 'She entered at 15, after asking Pope Leo XIII for permission.'),
      Q('What is Th\u00e9r\u00e8se\'s way of holiness often called?', ['The little way', 'The narrow road', 'The royal road', 'The way of light'], 0, 'Her little way is doing small things with great love and trusting God like a child.'),
      Q('What did Th\u00e9r\u00e8se promise about heaven?', ['To spend it doing good on earth', 'To return as a bird', 'To write more books', 'To appear to her sisters'], 0, 'She said she would spend her heaven doing good on earth.'),
      Q('Of what is Th\u00e9r\u00e8se a patron, though she never left France as a missionary?', ['The missions', 'Sailors', 'Musicians', 'Farmers'], 0, 'She prayed and offered her life for missionaries, and was named patron of the missions.'),
    ],
  },
  {
    id: 'kateri', name: 'St Kateri Tekakwitha', years: '1656 to 1680',
    intro: 'A young Mohawk woman known as the Lily of the Mohawks, the first Native American saint.',
    source: 'Benedict XVI, homily of 21 October 2012.',
    questions: [
      Q('To which people did Kateri belong?', ['Mohawk', 'Apache', 'Cherokee', 'Sioux'], 0, 'Her father was a Mohawk chief and her mother a Christian Algonquin.'),
      Q('What illness in childhood left Kateri\'s face scarred and her eyes weak?', ['Smallpox', 'Measles', 'Typhus', 'Cholera'], 0, 'A smallpox epidemic took her parents and brother and left her scarred.'),
      Q('Where did Kateri move to live among Christian Native Americans?', ['Kahnawake, near Montreal', 'Quebec City', 'Boston', 'Santa Fe'], 0, 'She went to the mission of St Francis Xavier at Kahnawake.'),
      Q('In which year was Kateri canonised?', ['1950', '1980', '2012', '2020'], 2, 'Pope Benedict XVI canonised her on 21 October 2012.'),
      Q('By what loving name is Kateri known?', ['Lily of the Mohawks', 'Rose of the Plains', 'Star of the North', 'Flower of the Lakes'], 0, 'She is called the Lily of the Mohawks.'),
    ],
  },
  {
    id: 'rose-lima', name: 'St Rose of Lima', years: '1586 to 1617',
    intro: 'A Dominican tertiary of Lima, the first person born in the Americas to be canonised.',
    source: 'Roman Martyrology, 23 August; Benedict XVI, Angelus, 23 August 2006.',
    questions: [
      Q('In which city was Rose born?', ['Lima', 'Cusco', 'Quito', 'Mexico City'], 0, 'She was born in Lima, in the Viceroyalty of Peru.'),
      Q('What was Rose\'s baptismal name?', ['Isabel', 'Juana', 'Mar\u00eda', 'Catalina'], 0, 'She was baptised Isabel, and was called Rose because of her beauty.'),
      Q('Which saint did Rose take as her model?', ['St Catherine of Siena', 'St Clare', 'St Teresa', 'St Monica'], 0, 'Like St Catherine of Siena, she became a Dominican tertiary living at home.'),
      Q('For whom did Rose care in a room of her family\'s house?', ['The sick and the poor', 'Soldiers', 'Sailors', 'Students'], 0, 'She nursed the sick, the poor and abandoned children.'),
      Q('Of which continent is Rose a patron?', ['South America', 'Africa', 'Asia', 'Europe'], 0, 'She is patron of Peru, Lima and the Americas, including South America.'),
    ],
  },
  {
    id: 'juan-diego', name: 'St Juan Diego', years: '1474 to 1548',
    intro: 'The humble indigenous man to whom Our Lady appeared at Tepeyac in 1531.',
    source: 'John Paul II, homily of 31 July 2002; Nican Mopohua.',
    questions: [
      Q('On which hill did Our Lady appear to Juan Diego?', ['Tepeyac', 'Tabor', 'Sinai', 'Carmel'], 0, 'The apparitions took place at Tepeyac, near Mexico City.'),
      Q('In which year did the apparitions take place?', ['1492', '1521', '1531', '1600'], 2, 'Our Lady appeared to Juan Diego in December 1531.'),
      Q('What did Juan Diego carry flowers in to the bishop?', ['His tilma, a cloak', 'A basket', 'A clay pot', 'A leather bag'], 0, 'He carried Castilian roses in his tilma.'),
      Q('What appeared on the tilma when Juan Diego opened it?', ['The image of Our Lady of Guadalupe', 'A golden cross', 'A map', 'A written prayer'], 0, 'The image of Our Lady of Guadalupe was left on his cloak.'),
      Q('Who canonised Juan Diego, in 2002?', ['John Paul II', 'Paul VI', 'Benedict XVI', 'Pius XII'], 0, 'Pope John Paul II canonised him in Mexico City on 31 July 2002.'),
    ],
  },
  {
    id: 'bakhita', name: 'St Josephine Bakhita', years: 'c. 1869 to 1947',
    intro: 'A Sudanese woman who was kidnapped and enslaved, found faith in Italy and became a Canossian sister.',
    source: 'Benedict XVI, Spe Salvi, 3; John Paul II, homily of 1 October 2000.',
    questions: [
      Q('In which country was Bakhita born?', ['Sudan', 'Ethiopia', 'Kenya', 'Egypt'], 0, 'She was born in the Darfur region of Sudan.'),
      Q('What does the name Bakhita, given by her kidnappers, mean?', ['Fortunate', 'Brave', 'Little one', 'Star'], 0, 'The slavers called her Bakhita, meaning fortunate.'),
      Q('In which country did Bakhita come to know the Christian faith?', ['Italy', 'France', 'Spain', 'Portugal'], 0, 'She was brought to Italy, where she lived in Venice and later became a sister.'),
      Q('Which religious congregation did Bakhita join?', ['Canossian Daughters of Charity', 'Poor Clares', 'Carmelites', 'Sisters of St Joseph'], 0, 'She joined the Canossian sisters and served in Schio for many years.'),
      Q('What does Pope Benedict XVI call Bakhita in Spe Salvi?', ['A model of hope', 'A teacher of nations', 'A light of Rome', 'A mother of the poor'], 0, 'Spe Salvi presents her as a witness of hope who came to know the God of hope.'),
    ],
  },
  {
    id: 'andrew-kim', name: 'St Andrew Kim Taegon', years: '1821 to 1846',
    intro: 'The first Korean-born Catholic priest, martyred at the age of 25.',
    source: 'John Paul II, homily of 6 May 1984; Francis, homily of 16 August 2014.',
    questions: [
      Q('In which country was Andrew Kim born?', ['Korea', 'Japan', 'China', 'Vietnam'], 0, 'He was born in Korea, where his father, also a martyr, was a catechist.'),
      Q('What was Andrew Kim the first Korean to become?', ['A Catholic priest', 'A bishop', 'A monk', 'A king'], 0, 'He was the first Korean-born Catholic priest.'),
      Q('Where did Andrew Kim study for the priesthood?', ['Macau', 'Rome', 'Paris', 'Manila'], 0, 'He studied at the seminary in Macau.'),
      Q('In which year was Andrew Kim martyred?', ['1801', '1839', '1846', '1866'], 2, 'He was martyred near Seoul in 1846.'),
      Q('With whom is Andrew Kim honoured on 20 September?', ['St Paul Chong Hasang and companions', 'St Francis Xavier', 'St Lorenzo Ruiz', 'St Andrew Dung-Lac'], 0, 'He is celebrated with St Paul Chong Hasang and their companions, the Korean martyrs.'),
    ],
  },
  {
    id: 'lorenzo-ruiz', name: 'St Lorenzo Ruiz', years: 'c. 1594 to 1637',
    intro: 'A Filipino layman and father of a family, the first Filipino saint.',
    source: 'John Paul II, homily of 18 October 1987.',
    questions: [
      Q('In which city was Lorenzo Ruiz born?', ['Manila', 'Cebu', 'Nagasaki', 'Macau'], 0, 'He was born in Binondo, Manila.'),
      Q('In which country was Lorenzo Ruiz martyred?', ['Japan', 'China', 'Korea', 'Vietnam'], 0, 'He was martyred in Nagasaki, Japan, in 1637.'),
      Q('What was Lorenzo\'s role in the Church in Manila?', ['A clerk and helper for the Dominicans', 'A bishop', 'A priest', 'A soldier'], 0, 'He worked as a clerk and sacristan for the Dominicans.'),
      Q('Who canonised Lorenzo Ruiz, in 1987?', ['John Paul II', 'Paul VI', 'Pius XII', 'Benedict XVI'], 0, 'Pope John Paul II canonised him on 18 October 1987.'),
      Q('What was Lorenzo\'s state of life?', ['He was married with children', 'He was a monk', 'He was a hermit', 'He was a friar'], 0, 'He was a layman, married, with three children.'),
    ],
  },
  {
    id: 'cyril-methodius', name: 'Sts Cyril and Methodius', years: '9th century',
    intro: 'Brothers from Thessalonica who brought the Gospel to the Slavic peoples. Co-patrons of Europe.',
    source: 'John Paul II, Slavorum Apostoli (1985); John Paul II, Egregiae Virtutis (1980).',
    questions: [
      Q('In which city were Cyril and Methodius born?', ['Thessalonica', 'Constantinople', 'Rome', 'Athens'], 0, 'They were born in Thessalonica, in today\'s Greece.'),
      Q('Which people did the brothers go to serve in 863?', ['The Great Moravians', 'The Irish', 'The Franks', 'The Saxons'], 0, 'They were sent to Great Moravia at the request of Prince Rastislav.'),
      Q('What did Cyril devise for the Slavic language?', ['An alphabet', 'A new calendar', 'A style of church building', 'A musical notation'], 0, 'He devised the Glagolitic alphabet, suited to the Slavic sounds.'),
      Q('What did the brothers translate into Slavonic?', ['The Scriptures and the liturgy', 'Roman law', 'Greek philosophy', 'Lives of emperors'], 0, 'They translated the Bible and liturgical texts so the people could worship in their own tongue.'),
      Q('Who named Cyril and Methodius co-patrons of Europe?', ['John Paul II', 'Paul VI', 'Pius XI', 'Leo XIII'], 0, 'Pope John Paul II did so in 1980, alongside St Benedict.'),
    ],
  },
  {
    id: 'bridget', name: 'St Bridget of Sweden', years: '1303 to 1373',
    intro: 'A Swedish wife, mother and mystic who founded the Bridgettine order. Co-patron of Europe.',
    source: 'John Paul II, Spes Aedificandi (1999); Benedict XVI, General Audience, 27 October 2010.',
    questions: [
      Q('In which country was Bridget born?', ['Sweden', 'Norway', 'Denmark', 'Finland'], 0, 'Bridget was born into a noble Swedish family.'),
      Q('How many children did Bridget have?', ['Two', 'Four', 'Eight', 'Twelve'], 2, 'She and her husband Ulf had eight children; one daughter is St Catherine of Sweden.'),
      Q('In which city did Bridget spend the last years of her life?', ['Rome', 'Paris', 'Stockholm', 'Avignon'], 0, 'She lived in Rome from 1349 and died there in 1373.'),
      Q('Where did Bridget go on pilgrimage in 1372?', ['The Holy Land', 'Santiago de Compostela only', 'Canterbury', 'Cologne'], 0, 'She made a pilgrimage to the Holy Land late in life.'),
      Q('Which pope named Bridget a co-patron of Europe in 1999?', ['John Paul II', 'Paul VI', 'Benedict XVI', 'Pius XII'], 0, 'Pope John Paul II named her, with St Catherine of Siena and St Teresa Benedicta of the Cross.'),
    ],
  },
  {
    id: 'mary-mackillop', name: 'St Mary MacKillop', years: '1842 to 1909',
    intro: 'The Australian foundress of the Sisters of St Joseph of the Sacred Heart, who served poor children in the bush.',
    source: 'Benedict XVI, homily of 17 October 2010.',
    questions: [
      Q('In which country was Mary MacKillop born?', ['Australia', 'Scotland', 'Ireland', 'New Zealand'], 0, 'She was born in Melbourne, to Scottish immigrant parents.'),
      Q('Which congregation did Mary co-found with Fr Julian Tenison Woods?', ['Sisters of St Joseph of the Sacred Heart', 'Sisters of Mercy', 'Presentation Sisters', 'Loreto Sisters'], 0, 'The Josephites began in Penola, South Australia, in 1866.'),
      Q('Whom did Mary\'s sisters especially serve?', ['Poor children in the countryside', 'Royal families', 'University students only', 'Soldiers'], 0, 'They opened schools for poor children, including in remote areas.'),
      Q('In which year was Mary MacKillop canonised?', ['1973', '1995', '2010', '2015'], 2, 'Pope Benedict XVI canonised her on 17 October 2010.'),
      Q('Mary MacKillop was the first saint from which country?', ['Australia', 'New Zealand', 'Canada', 'South Africa'], 0, 'She is Australia\'s first saint.'),
    ],
  },
  {
    id: 'charbel', name: 'St Charbel Makhlouf', years: '1828 to 1898',
    intro: 'A Lebanese Maronite monk and hermit known for prayer, silence and miracles.',
    source: 'Paul VI, homily of 9 October 1977.',
    questions: [
      Q('In which country was Charbel born?', ['Lebanon', 'Syria', 'Egypt', 'Jordan'], 0, 'He was born in Bekaa Kafra, a mountain village in northern Lebanon.'),
      Q('Which Church did Charbel belong to?', ['Maronite', 'Coptic', 'Armenian', 'Syro-Malabar'], 0, 'He was a monk of the Maronite Church, an Eastern Catholic Church.'),
      Q('Which saint\'s name did he take when he became a monk?', ['Charbel, a martyr of Antioch', 'Anthony', 'Benedict', 'Basil'], 0, 'He took the name Charbel after an early martyr; he was baptised Youssef.'),
      Q('What kind of life did Charbel live for the last 23 years?', ['A hermit\'s life', 'A life as a bishop', 'A life as a missionary abroad', 'A life as a teacher'], 0, 'He lived as a hermit at the hermitage of St Peter and Paul, near Annaya.'),
      Q('Who canonised Charbel in 1977?', ['Paul VI', 'John Paul II', 'Pius XII', 'John XXIII'], 0, 'Pope Paul VI canonised him on 9 October 1977.'),
    ],
  },
  {
    id: 'augustine', name: 'St Augustine of Hippo', years: '354 to 430',
    intro: 'A bishop of North Africa, one of the greatest teachers of the Church, and author of the Confessions.',
    source: 'Augustine, Confessions; Benedict XVI, General Audiences, January and February 2008.',
    questions: [
      Q('In which town was Augustine born?', ['Thagaste', 'Hippo', 'Carthage', 'Milan'], 0, 'He was born in Thagaste, in today\'s Algeria.'),
      Q('Who was Augustine\'s mother, who prayed for his conversion?', ['St Monica', 'St Helena', 'St Anne', 'St Paula'], 0, 'St Monica prayed for many years for her son.'),
      Q('In which city was Augustine baptised by St Ambrose?', ['Milan', 'Rome', 'Carthage', 'Hippo'], 0, 'Ambrose baptised him in Milan at Easter in 387.'),
      Q('Of which city was Augustine bishop?', ['Hippo', 'Carthage', 'Alexandria', 'Rome'], 0, 'He served as bishop of Hippo for about 35 years.'),
      Q('What is the name of Augustine\'s famous account of his life and conversion?', ['Confessions', 'City of God', 'On the Trinity', 'Retractions'], 0, 'The Confessions is a prayerful account of his search for God.'),
    ],
  },
  {
    id: 'monica', name: 'St Monica', years: '331 to 387',
    intro: 'The mother of St Augustine, whose patient prayer and tears helped lead him to faith.',
    source: 'Augustine, Confessions, Book IX; feast 27 August.',
    questions: [
      Q('Which saint was Monica\'s son?', ['Augustine', 'Ambrose', 'Jerome', 'Gregory'], 0, 'Monica was the mother of St Augustine of Hippo.'),
      Q('What was Monica\'s husband, Patricius, before his conversion?', ['A pagan', 'A priest', 'A monk', 'A bishop'], 0, 'Patricius was a pagan who was baptised near the end of his life.'),
      Q('Which bishop comforted Monica about her son?', ['St Ambrose', 'St Leo', 'St Cyprian', 'St Martin'], 0, 'Ambrose told her that the child of such tears could not be lost.'),
      Q('In which Italian port did Monica die?', ['Ostia', 'Naples', 'Genoa', 'Brindisi'], 0, 'She died at Ostia, near Rome, while waiting to sail home to Africa.'),
      Q('Of whom is Monica a patron?', ['Mothers', 'Sailors', 'Soldiers', 'Musicians'], 0, 'She is a patron of mothers and married women.'),
    ],
  },
  {
    id: 'kolbe', name: 'St Maximilian Kolbe', years: '1894 to 1941',
    intro: 'A Polish Franciscan priest who gave his life for another prisoner at Auschwitz.',
    source: 'John Paul II, homily of 10 October 1982.',
    questions: [
      Q('In which country was Maximilian Kolbe born?', ['Poland', 'Germany', 'Austria', 'Lithuania'], 0, 'He was born in Zdu\u0144ska Wola, in Poland.'),
      Q('Which religious order did Kolbe join?', ['Franciscans (Conventual)', 'Jesuits', 'Dominicans', 'Salesians'], 0, 'He joined the Conventual Franciscans.'),
      Q('What was the name of the large friary Kolbe founded near Warsaw?', ['Niepokalan\u00f3w', 'Monte Cassino', 'Cluny', 'Jasna G\u00f3ra'], 0, 'Niepokalan\u00f3w, the City of the Immaculate, became a centre of publishing and prayer.'),
      Q('In which camp did Kolbe die?', ['Auschwitz', 'Dachau', 'Buchenwald', 'Treblinka'], 0, 'He was imprisoned at Auschwitz, where he died in 1941.'),
      Q('What did Kolbe do at Auschwitz that made him a martyr of charity?', ['He volunteered to die in place of another prisoner', 'He escaped and rescued others', 'He led a revolt', 'He hid children'], 0, 'He offered his life for Franciszek Gajowniczek, a man with a family.'),
    ],
  },
  {
    id: 'teresa-calcutta', name: 'St Teresa of Calcutta', years: '1910 to 1997',
    intro: 'Mother Teresa, foundress of the Missionaries of Charity, who served the poorest of the poor.',
    source: 'John Paul II, homily of 19 October 2003; Francis, homily of 4 September 2016.',
    questions: [
      Q('In which city was Mother Teresa born?', ['Skopje', 'Rome', 'Calcutta', 'Vienna'], 0, 'She was born Agnes Gonxha Bojaxhiu in Skopje, now in North Macedonia.'),
      Q('Which congregation did she first join?', ['Sisters of Loreto', 'Poor Clares', 'Canossians', 'Daughters of Charity'], 0, 'She joined the Sisters of Loreto and was sent to India.'),
      Q('In which city did Mother Teresa begin her work with the poor in the slums?', ['Calcutta', 'Mumbai', 'Delhi', 'Dhaka'], 0, 'She left the Loreto convent in 1948 to serve the poorest in Calcutta.'),
      Q('What is the congregation she founded called?', ['Missionaries of Charity', 'Sisters of St Joseph', 'Little Sisters of the Poor', 'Ursulines'], 0, 'The Missionaries of Charity began in 1950.'),
      Q('Which prize did Mother Teresa receive in 1979?', ['Nobel Peace Prize', 'Templeton Prize only', 'Pulitzer Prize', 'Sakharov Prize'], 0, 'She was awarded the Nobel Peace Prize in 1979.'),
    ],
  },
  {
    id: 'thomas-apostle', name: 'St Thomas the Apostle', years: '1st century',
    intro: 'One of the Twelve, who confessed the risen Jesus as "My Lord and my God". Honoured as the apostle of India.',
    source: 'John 20:24-29; Benedict XVI, General Audience, 27 September 2006.',
    questions: [
      Q('What did Thomas say when the other disciples told him they had seen the risen Lord?', ['Unless I see, I will not believe', 'I will go and tell others', 'Let us go to Galilee', 'I knew he would rise'], 0, 'Thomas wanted to see and touch the wounds of Jesus before believing.'),
      Q('What did Thomas say when he saw the risen Jesus?', ['My Lord and my God', 'Rabbi, teach us', 'You are the prophet', 'Peace be with you'], 0, 'His words are one of the clearest confessions of the divinity of Christ.'),
      Q('By what other name is Thomas known in John\'s Gospel?', ['Didymus, the Twin', 'Boanerges', 'Cephas', 'Zelotes'], 0, 'John calls him Thomas, called Didymus.'),
      Q('To which country is Thomas traditionally said to have carried the Gospel?', ['India', 'Spain', 'Ethiopia', 'Ireland'], 0, 'Ancient tradition holds that Thomas preached in India and was martyred there.'),
      Q('On which date is St Thomas the Apostle celebrated in the Roman calendar?', ['3 July', '21 December', '29 June', '30 November'], 0, 'His feast is kept on 3 July in the Roman calendar.'),
    ],
  },
];
