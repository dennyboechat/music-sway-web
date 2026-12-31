import React from 'react';
import parse from 'html-react-parser';
import DOMPurify from 'dompurify';
import classnames from 'classnames';
import styles from '@/styles/general.module.css';

// Harmless for security, but they could restyle or imitate the app.
const SANITIZE_OPTIONS = { FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'] };

const HtmlParser = ({ content, className }: { content?: string | null, className?: string }) => {
    // Songs can come from other people, so never render their HTML as it is.
    // DOMPurify needs a browser. Songs are only shown after the sign in, so the server has none to render.
    const parsedContent = React.useMemo(
        () => content && DOMPurify.isSupported ? parse(DOMPurify.sanitize(content, SANITIZE_OPTIONS)) : '',
        [content]
    );

    return (
        <div className={classnames(styles.html_content, className)}>
            {parsedContent}
        </div>
    );
};

export default HtmlParser;
