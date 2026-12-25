import { useState } from "react";
import helpStyles from "../CSS/Help.module.css";
import { Outlet } from "react-router-dom";
import LeftSideBusiness from "../Components/LeftSide/LeftSideBusiness";
import { Button } from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";

const HELP_API = [
  {
    videoId: "FQ81qC--q6k",
    si: "Spo9U1qSUdxv5U2K",
    Description: "How to register, login and forgot password",
    url: "https://www.youtube.com/watch?v=FQ81qC--q6k",
  },
  {
    videoId: "NWCT9229vYM",
    si: "xAmfL2Meq-lzO0BC",
    Description: "How to create business",
    url: "https://www.youtube.com/watch?v=NWCT9229vYM",
  },
  {
    videoId: "DnaoLIWV1ls",
    si: "IfXfR6YLmED3SUl8",
    Description: "how to add items",
    url: "https://www.youtube.com/watch?v=DnaoLIWV1ls",
  },
  {
    videoId: "WLGR7dZKGZw",
    si: "aIZaxiqX7vikxiif",
    Description: "how to make transaction registration",
    url: "https://www.youtube.com/watch?v=WLGR7dZKGZw",
  },
  {
    videoId: "7s9FFZZ78cg",
    si: "sUf-6NP_9wAdYZbu",
    Description: "how to make follow up on credit sales",
    url: "https://www.youtube.com/watch?v=7s9FFZZ78cg",
  },
  {
    videoId: "WoTu1XoEV-E",
    si: "WaRYFx1D8FfXyl_-",
    Description: "how to add employees in your business",
    url: "https://www.youtube.com/watch?v=WoTu1XoEV-E",
  },
  {
    videoId: "1uOt58ZH51U",
    si: "3CsGuunJvlmuBRjQ",
    Description: "How to see inventory in your business",
    url: "https://www.youtube.com/watch?v=1uOt58ZH51U",
  },
];

function Help() {
  const [loadedVideos, setLoadedVideos] = useState({});

  const goTo = (path) => {
    window.open(path, "_blank");
  };

  // Mount each YouTube iframe only after the user clicks play to avoid eager embed overhead.
  const renderPlayer = ({ videoId, si, Description }) => {
    if (loadedVideos[videoId]) {
      return (
        <iframe
          width="300"
          height="315"
          src={`https://www.youtube.com/embed/${videoId}?si=${si}&autoplay=1`}
          title="YouTube video player"
          frameBorder="0"
          allow="fullscreen; accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      );
    }

    return (
      <button
        type="button"
        onClick={() =>
          setLoadedVideos((prev) => ({ ...prev, [videoId]: true }))
        }
        aria-label={`Play ${Description}`}
        style={{
          position: "relative",
          width: 300,
          height: 315,
          padding: 0,
          border: "none",
          cursor: "pointer",
          backgroundColor: "#000",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        <img
          src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
          alt={Description}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <span
          style={{
            position: "absolute",
            width: 60,
            height: 42,
            borderRadius: 10,
            backgroundColor: "rgba(255, 0, 0, 0.88)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <PlayArrowIcon fontSize="large" />
        </span>
      </button>
    );
  };

  return (
    <div
      style={{
        alignItems: "center",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <div className={helpStyles.helpContainer}>
        {window.innerWidth > 768 && (
          <div className={helpStyles.LeftHelpContainer}>
            <LeftSideBusiness className={helpStyles.LeftSideBusiness} />
          </div>
        )}
        <div className={helpStyles.helpMiddelContainer}>
          <br />
          <h3> Manuals on how to use stock managements</h3>
          <br />
          <ul className={helpStyles.helpUL}>
            {HELP_API.map((item) => {
              return (
                <li key={item.videoId}>
                  {renderPlayer(item)}
                  <div className={helpStyles.TitleOfHelp}>
                    {item.Description}
                  </div>
                  <Button
                    sx={{ display: "block", margin: "auto" }}
                    onClick={() => goTo(item.url)}
                  >
                    learn More{" "}
                  </Button>
                </li>
              );
            })}
          </ul>
          <Outlet />
          <h3>More help on contact</h3>
          <ul className={helpStyles.helpContact}>
            <li></li>
            <li>
              Phone &nbsp; <a href="tel:+251922112480">+251922112480</a>
            </li>

            <li>
              Message me on &nbsp;
              <a href="https://wa.me/+251922112480"> WhatsApp</a>
            </li>
            <li>
              Message me on &nbsp;<a href="tel:+251922112480"> Telegram</a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
export default Help;
