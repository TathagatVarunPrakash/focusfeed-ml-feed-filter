// Labelled benchmark for the FocusFeed relevance model.
// Topics: a student focused on DSA + programming + ML.
const ML = require("../focus-model.js");
const TOPICS = "data structures, algorithms, programming, machine learning";

const relevant = [
  "Binary search tree insertion and deletion explained",
  "Dynamic programming patterns for coding interviews",
  "Graph algorithms: Dijkstra shortest path walkthrough",
  "How hash tables work under the hood",
  "Sorting algorithms compared: quicksort vs mergesort",
  "Recursion and backtracking problems solved step by step",
  "Linked list reversal in Python",
  "Machine learning basics: linear regression from scratch",
  "Neural networks explained visually",
  "Python programming tutorial for beginners",
  "JavaScript array methods you must know",
  "System design: designing a URL shortener",
  "Operating systems: process scheduling algorithms",
  "Database indexing and B-trees explained",
  "Competitive programming roadmap for beginners",
  "Understanding time complexity and Big O notation",
  "Stack and queue data structures with examples",
  "Gradient descent optimization in machine learning",
  "Build a REST API with Node and Express",
  "Git and GitHub crash course for developers",
  "Two pointer technique for array problems",
  "Sliding window algorithm pattern explained",
  "Heap data structure and priority queues",
  "Trie data structure for autocomplete systems",
  "Convolutional neural networks for image classification",
  "Transformer architecture in deep learning",
  "SQL joins explained with examples",
  "Object oriented programming principles in Java",
  "How compilers work: lexical analysis",
  "Binary search on answer technique",
];
const irrelevant = [
  "Celebrity wedding photos you missed",
  "Funny cat compilation part 12",
  "Prank on strangers gone wrong",
  "Top 10 goals of the football season",
  "Makeup tutorial for beginners",
  "Luxury car review and test drive",
  "Movie trailer official release",
  "Dance challenge viral video",
  "Cooking biryani at home recipe",
  "Travel vlog: weekend in the mountains",
  "Gaming highlights insane clutch moment",
  "Fashion haul and outfit ideas",
  "Astrology predictions for this week",
  "Comedy standup special clips",
  "Real estate tour of a mansion",
  "Fishing trip with friends",
  "Makeup products review and swatches",
  "Cricket match highlights last over thriller",
  "Pet dog tricks compilation",
  "Home renovation before and after",
  "Sneaker unboxing and review",
  "Relationship advice for couples",
  "Horror movie explained in Hindi",
  "Street food tour night market",
  "Wedding dance performance video",
  "Car modification and exhaust sound",
  "Beauty skincare routine morning",
  "Football transfer news and rumours",
  "Funny memes compilation daily",
  "Luxury watch collection showcase",
];

const corpus = [...relevant, ...irrelevant];
const idf = ML.buildIdf(corpus);
const profile = ML.buildProfile(TOPICS, [], [], idf);
const THRESHOLD = 0.04;
let tp = 0, fp = 0, fn = 0, tn = 0;
for (const t of relevant) (ML.score(t, profile, idf) >= THRESHOLD ? tp++ : fn++);
for (const t of irrelevant) (ML.score(t, profile, idf) >= THRESHOLD ? fp++ : tn++);
const precision = tp / (tp + fp), recall = tp / (tp + fn);
const f1 = 2 * precision * recall / (precision + recall);
const accuracy = (tp + tn) / corpus.length;
console.log(JSON.stringify({
  topics: TOPICS, threshold: THRESHOLD, n: corpus.length,
  tp, fp, fn, tn,
  precision: +precision.toFixed(3), recall: +recall.toFixed(3),
  f1: +f1.toFixed(3), accuracy: +accuracy.toFixed(3),
}, null, 2));

// Feedback learning check: disliking gaming titles should lower their score.
const gaming = "Programming gaming highlights and coding gameplay";
const before = ML.score(gaming, profile, idf);
const profile2 = ML.buildProfile(TOPICS, [], [gaming, "coding gaming gameplay stream"], idf);
const after = ML.score(gaming, profile2, idf);
console.log(`feedback learning: gaming score ${before.toFixed(3)} -> ${after.toFixed(3)}`);
