import Header from "./components/Header.jsx";
import PosterUpload from "./components/PosterUpload.jsx";
import UploadedPosters from "./components/UploadedPosters.jsx";
import JobDetails from "./components/JobDetails.jsx";
import Footer from "./components/Footer.jsx";
import usePage from "./usePage.js";

export default function App() {
  const page = usePage();
  return (
    <>
      <Header />
      <main>
        {/* The upload page and the list stay in place. The one we are not on is only hidden, so
            an upload keeps going, and the list stays as it was, when the person looks elsewhere.
            A job is opened fresh each time. */}
        <div className="page" hidden={page.name !== "upload"}>
          <PosterUpload />
        </div>
        <div className="page" hidden={page.name !== "uploaded"}>
          <UploadedPosters />
        </div>
        {page.name === "job" && <JobDetails posterId={page.posterId} index={page.index} />}
      </main>
      <Footer />
    </>
  );
}
