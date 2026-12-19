require('dotenv').config();const express=require('express');const cors=require('cors');const connectDB=require('./config/db');
const app=express();const origins=(process.env.CLIENT_URL||'http://localhost:5173').split(',').map(s=>s.trim());
app.use(cors({origin:(o,cb)=>cb(null,!o||origins.includes(o)||o.endsWith('.vercel.app'))}));app.use(express.json({limit:'4mb'}));
app.get('/',(req,res)=>res.json({message:'3W Social API running'}));app.get('/api/health',(req,res)=>res.json({status:'ok'}));
app.use('/api/auth',require('./routes/auth'));app.use('/api/posts',require('./routes/posts'));
app.use((req,res)=>res.status(404).json({message:'Route not found'}));
const PORT=process.env.PORT||5000;connectDB().then(()=>app.listen(PORT,()=>console.log(`Server on ${PORT}`))).catch(e=>{console.error(e);process.exit(1);});
