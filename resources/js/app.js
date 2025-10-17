/**
 * First we will load all of this project's JavaScript dependencies which
 * includes React and other helpers. It's a great starting point while
 * building robust, powerful web applications using React + Laravel.
 */

require('./bootstrap');

/**
 * Next, we will create a fresh React component instance and attach it to
 * the page. Then, you may begin adding components to this application
 * or customize the JavaScript scaffolding to fit your unique needs.
 */

// Entrypoint: mount SPA router which controls Navbar visibility.
require('./components/Routers.js');

// Note: Do not render Navbar here. Routers.js will mount the Navbar conditionally
// so the login page (and other public routes) can be displayed without the sidebar.

