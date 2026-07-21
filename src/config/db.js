const mongoose=require('mongoose');

async function connectDB(){
  try {
      await mongoose.connect(process.env.MONGO_URI);
    console.log('Database is connected successfully');
  } catch (error) {

    console.error(error);
    console.log('Error connecting to DB');
    process.exit(1);
    
  }
}

module.exports=connectDB;