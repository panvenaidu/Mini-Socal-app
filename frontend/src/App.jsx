import { useEffect, useState } from 'react';
import { api } from './api';

const initials = (name='?') => name.slice(0,2).toUpperCase();
const timeAgo = (date) => new Date(date).toLocaleString([], {dateStyle:'medium', timeStyle:'short'});

export default function App(){
  const [user,setUser]=useState(()=>JSON.parse(localStorage.getItem('user')||'null'));
  const [posts,setPosts]=useState([]);
  const [mode,setMode]=useState('login');
  const [form,setForm]=useState({username:'',email:'',password:''});
  const [text,setText]=useState(''); const [image,setImage]=useState('');
  const [comments,setComments]=useState({});
  const [error,setError]=useState(''); const [loading,setLoading]=useState(true);

  const load=async()=>{try{setPosts(await api('/posts'));}catch(e){setError(e.message)}finally{setLoading(false)}};
  useEffect(()=>{load()},[]);

  const auth=async(e)=>{e.preventDefault();setError('');try{
    const data=await api(`/auth/${mode}`,{method:'POST',body:JSON.stringify(form)});
    localStorage.setItem('token',data.token);localStorage.setItem('user',JSON.stringify(data.user));setUser(data.user);
  }catch(err){setError(err.message)}};

  const logout=()=>{localStorage.removeItem('token');localStorage.removeItem('user');setUser(null)};

  const onImage=(e)=>{const file=e.target.files[0];if(!file)return;
    if(file.size>2*1024*1024){setError('Image must be under 2MB');return}
    const reader=new FileReader();reader.onload=()=>setImage(reader.result);reader.readAsDataURL(file);};

  const create=async(e)=>{e.preventDefault();setError('');try{
    const post=await api('/posts',{method:'POST',body:JSON.stringify({text,image})});
    setPosts([post,...posts]);setText('');setImage('');
  }catch(err){setError(err.message)}};

  const like=async(id)=>{if(!user){setError('Login to like posts');return}try{
    const updated=await api(`/posts/${id}/like`,{method:'POST'});setPosts(posts.map(p=>p._id===id?updated:p));
  }catch(e){setError(e.message)}};

  const comment=async(id)=>{if(!user){setError('Login to comment');return}try{
    const updated=await api(`/posts/${id}/comments`,{method:'POST',body:JSON.stringify({text:comments[id]||''})});
    setPosts(posts.map(p=>p._id===id?updated:p));setComments({...comments,[id]:''});
  }catch(e){setError(e.message)}};

  return <div className="shell">
    <header><div className="brand"><span>3W</span><div><h1>Social</h1><p>Share moments with everyone</p></div></div>
      {user?<div className="session"><div className="avatar">{initials(user.username)}</div><b>@{user.username}</b><button className="ghost" onClick={logout}>Logout</button></div>:<span className="badge">Public feed</span>}
    </header>

    {error&&<div className="error">{error}<button onClick={()=>setError('')}>×</button></div>}

    <main>
      <aside>
        {!user?<section className="card auth"><h2>{mode==='login'?'Welcome back':'Create account'}</h2>
          <form onSubmit={auth}>
            {mode==='register'&&<input placeholder="Username" value={form.username} onChange={e=>setForm({...form,username:e.target.value})} required/>}
            <input type="email" placeholder="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/>
            <input type="password" placeholder="Password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required/>
            <button className="primary">{mode==='login'?'Login':'Register'}</button>
          </form>
          <p>{mode==='login'?'New here?':'Already registered?'} <button className="link" onClick={()=>setMode(mode==='login'?'register':'login')}>{mode==='login'?'Create account':'Login'}</button></p>
        </section>:
        <section className="card composer"><h2>Create post</h2><form onSubmit={create}>
          <textarea placeholder={`What's happening, ${user.username}?`} value={text} onChange={e=>setText(e.target.value)} maxLength="1000" required/>
          <input placeholder="Image URL (optional)" value={image.startsWith('data:')?'':image} onChange={e=>setImage(e.target.value)}/>
          <label className="upload">Upload image<input type="file" accept="image/*" onChange={onImage}/></label>
          {image&&<img className="preview" src={image} alt="Preview"/>}
          <button className="primary">Post</button>
        </form></section>}
        <section className="card hint"><b>How it works</b><p>Anyone can view the feed. Login to post, like and comment. Your username is saved with every action.</p></section>
      </aside>

      <section className="feed"><div className="feedHead"><h2>Feed</h2><button className="ghost" onClick={load}>Refresh</button></div>
        {loading?<div className="card empty">Loading posts…</div>:posts.length===0?<div className="card empty">No posts yet. Be the first to share.</div>:
        posts.map(post=><article className="card post" key={post._id}>
          <div className="postHead"><div className="avatar">{initials(post.username)}</div><div><b>@{post.username}</b><small>{timeAgo(post.createdAt)}</small></div></div>
          <p className="postText">{post.text}</p>
          {post.image&&<img className="postImage" src={post.image} alt="Post"/>}
          <div className="actions"><button onClick={()=>like(post._id)}>♥ {post.likes.length} Like</button><span>💬 {post.comments.length} Comments</span></div>
          <div className="comments">{post.comments.map(c=><div key={c._id}><b>@{c.username}</b> {c.text}</div>)}</div>
          <div className="commentBox"><input placeholder={user?'Write a comment…':'Login to comment'} value={comments[post._id]||''} onChange={e=>setComments({...comments,[post._id]:e.target.value})} onKeyDown={e=>e.key==='Enter'&&comment(post._id)}/><button onClick={()=>comment(post._id)}>Comment</button></div>
        </article>)}
      </section>
    </main>
    <footer>Built for 3W Business Round 1 · React · Express · MongoDB</footer>
  </div>
}
