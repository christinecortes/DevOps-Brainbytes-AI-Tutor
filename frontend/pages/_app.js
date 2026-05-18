import '../styles/globals.css';
import Head from 'next/head';
import Navbar from '../components/Navbar';

function MyApp({ Component, pageProps }) {
  return (
    <>
      <Head>
        <title>BrainBytes AI Tutor</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Your friendly AI study buddy." />
      </Head>
      <Navbar />
      <main className="container">
        <Component {...pageProps} />
      </main>
    </>
  );
}

export default MyApp;
