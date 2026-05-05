import React from "react";
import "./LoadingScreen.css";

export default function LoadingScreen({ message = "Loading experience..." }) {
    return (
        <div className="et-loading-overlay">
            <div className="et-loading-content">
                <div className="et-brand-loader">
                    <span className="et-brand-text">Étoffe</span>
                </div>
                <p className="et-loading-msg">{message}</p>
            </div>
        </div>
    );
}
