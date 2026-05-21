function test(){
  Logger.log(similarityScore("hello", "hello") + " should be 1");
  Logger.log(similarityScore("hello", "Hello") + " should be 1");
  Logger.log(similarityScore("Hello", "hello") + " should be 1");
  Logger.log(similarityScore("kitten", "sitten") + " should be 0.8333");
  Logger.log(similarityScore("kitten", "sitting") + " should be 0.5714");
  Logger.log(similarityScore("books", "book") + " should be 0.8");
  Logger.log(similarityScore("cats", "dog") + " should be 0");
}