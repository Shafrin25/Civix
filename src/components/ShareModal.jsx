import React, { useState } from 'react';
import { FaFacebookF, FaTwitter, FaWhatsapp } from 'react-icons/fa';
import { IoClose } from 'react-icons/io5';
import './ShareModal.css';

const ShareModal = ({ isOpen, onClose, url = window.location.href }) => {
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const handleCopy = () => {
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleShare = (platform) => {
        let shareUrl = '';
        const text = encodeURIComponent('Check this out!');
        const encodedUrl = encodeURIComponent(url);

        switch (platform) {
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${text}`;
                break;
            case 'whatsapp':
                shareUrl = `https://wa.me/?text=${text}%20${encodedUrl}`;
                break;
            default:
                return;
        }
        window.open(shareUrl, '_blank', 'width=600,height=400');
    };

    return (
        <div className="share-modal-overlay" onClick={onClose}>
            <div className="share-modal-container" onClick={(e) => e.stopPropagation()}>

                {/* Header */}
                <div className="share-modal-header">
                    <h3>Share with</h3>
                    <button className="close-btn" onClick={onClose}>
                        <IoClose size={24} />
                    </button>
                </div>

                <div className="share-modal-divider"></div>

                {/* Social Icons */}
                <div className="share-section">
                    <p className="section-label">Share on</p>
                    <div className="social-icons-wrapper">
                        <button className="social-btn facebook" onClick={() => handleShare('facebook')}>
                            <FaFacebookF />
                        </button>
                        <button className="social-btn twitter" onClick={() => handleShare('twitter')}>
                            <FaTwitter />
                        </button>
                        <button className="social-btn whatsapp" onClick={() => handleShare('whatsapp')}>
                            <FaWhatsapp />
                        </button>
                    </div>
                </div>

                {/* Copy Link */}
                <div className="share-section">
                    <p className="section-label">Or copy link</p>
                    <div className="copy-link-wrapper">
                        <input type="text" readOnly value={url} className="copy-input" />
                        <button className="copy-action-btn" onClick={handleCopy}>
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                </div>

                {/* Toast Notification */}
                {copied && <div className="toast-notification">Link copied!</div>}

            </div>
        </div>
    );
};

export default ShareModal;
